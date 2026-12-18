import { test } from "node:test";
import assert from "node:assert/strict";
import { onRequest } from "../functions/api/feedback.js";

const env = {
  TURNSTILE_SECRET_KEY: "secret",
  RESEND_API_KEY: "test",
  FEEDBACK_FROM_EMAIL: "site@example.org",
  FEEDBACK_TO_EMAIL: "owner@example.org",
};
const submit = (fields = {}) => onRequest({
  env,
  request: new Request("https://example.org/api/feedback", {
    method: "POST",
    body: JSON.stringify({ subject: "Test", feedback: "Message", turnstileToken: "token", ...fields }),
  }),
});

test("missing or failed verification never reaches email", async (t) => {
  const upstream = t.mock.method(globalThis, "fetch", async () => Response.json({ success: false }));
  assert.equal((await submit({ turnstileToken: "" })).status, 400);
  assert.equal(upstream.mock.callCount(), 0);
  assert.equal((await submit()).status, 400);
  assert.equal(upstream.mock.callCount(), 1);
});

test("verified feedback uses the configured inbox and optional reply address", async (t) => {
  const upstream = t.mock.method(globalThis, "fetch", async (url) =>
    url.endsWith("/siteverify") ? Response.json({ success: true }) : Response.json({ id: "accepted" }));
  const result = await submit({ replyEmail: "visitor@example.org" });
  assert.equal((await result.json()).success, true);
  const [url, options] = upstream.mock.calls[1].arguments;
  assert.equal(url, "https://api.resend.com/emails");
  const mail = JSON.parse(options.body);
  assert.deepEqual(mail.to, [env.FEEDBACK_TO_EMAIL]);
  assert.equal(mail.reply_to, "visitor@example.org");
  assert.match(mail.text, /Message/);
});

test("rejection or missing receipt never reports success or logs feedback details", async (t) => {
  const log = t.mock.method(console, "error", () => {});
  const responses = [
    Response.json({ name: "validation_error", message: "private details" }, { status: 403 }),
    Response.json({}),
  ];
  t.mock.method(globalThis, "fetch", async (url) =>
    url.endsWith("/siteverify") ? Response.json({ success: true }) : responses.shift());
  for (let i = 0; i < 2; i++) {
    const response = await submit();
    assert.equal(response.status, 502);
    assert.equal((await response.json()).success, false);
  }
  assert.deepEqual(log.mock.calls[0].arguments, [
    "Feedback email rejected", { status: 403, code: "validation_error" },
  ]);
});
