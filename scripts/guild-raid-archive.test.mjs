import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { buildRaidArchive } from "../src/lib/guildRaidArchive.ts";
import { websiteSeason } from "../src/lib/guildRaidPublication.mjs";

const read = (file) => JSON.parse(readFileSync(new URL("../src/data/guild-raid/" + file, import.meta.url)));
const { seasons } = read("season-sources.json");
const ready = seasons
  .filter((s) => s.status === "Ready")
  .map((s) => ({
    seasonNumber: s.season,
    href: "/guild-raid/s" + s.season,
    startDate: s.startDate,
  }));
const lineups = ready.map((guide) => read("s" + guide.seasonNumber + "-lineup.json"));
const current = websiteSeason(seasons, read("website-season.json")).season;

test("release order, divider and gold follow the site selector through one to four available guides", () => {
  const batch = ready.slice(0, 5);
  for (const target of batch.slice(-4)) {
    const n = target.seasonNumber;
    const selection = websiteSeason(seasons, { schemaVersion: 1, currentSeason: n, bootstrap: null });
    const { rows, breakAt } = buildRaidArchive(selection.season, [...batch].reverse(), lineups);
    const active = rows.slice(0, breakAt);
    const previous = rows.slice(breakAt);
    assert.deepEqual(
      active.map((r) => r.season),
      batch.filter((s) => s.seasonNumber >= n).map((s) => s.seasonNumber),
    );
    assert.deepEqual(
      active.map((r) => r.status),
      ["current", "next", "upcoming", "upcoming"].slice(0, active.length),
    );
    assert.deepEqual(
      active.map((r) => Math.round(r.gold * 100)),
      [100, 62, 38, 24].slice(0, active.length),
    );
    assert.equal(previous[0].season, n - 1);
    assert.ok(previous.every((r, i) => r.season === n - 1 - i && r.gold === null && r.status === "past"));
  }
});

test("each structured guide links to the published boss and position", () => {
  const { rows } = buildRaidArchive(current, ready, lineups);
  assert.equal(rows[0].season, current);
  for (const row of rows.filter((row) => !row.sheet)) {
    const guide = read("s" + row.season + "-guide.json");
    assert.deepEqual(
      row.encounters.map((s) => s.tier),
      ["M1", "M2", "M3", "L1", "L2", "L3", "L4", "L5"],
    );
    for (const slot of row.encounters) {
      assert.equal(slot.boss, guide.slots.find((s) => s.tier === slot.tier).boss);
      assert.equal(slot.href, `/guild-raid/s${row.season}/#boss-${slot.tier.toLowerCase()}`);
    }
  }
});

test("original sheets retain slot counts, repeated bosses and padded URLs", () => {
  const rows = buildRaidArchive(current, ready, lineups).rows.filter((r) => r.sheet);
  assert.equal(rows.length, 17);
  assert.equal(rows.at(-1).href, "/guild-raid/s097/");
  for (const row of rows) {
    const mythic = row.season < 107 ? ["M1", "M2"] : ["M1", "M2", "M3"];
    assert.deepEqual(
      row.encounters.map((s) => s.tier),
      [...mythic, "L1", "L2", "L3", "L4", "L5"],
    );
    for (const s of row.encounters)
      assert.equal(s.href, row.href + (s.tier[0] === "M" ? "#mythic" : "#legendary"));
  }
  assert.deepEqual(
    rows
      .find((r) => r.season === 108)
      .encounters.filter((s) => s.boss === "Hive Tyrant")
      .map((s) => s.tier),
    ["L3", "L5"],
  );
});

test("a missing lineup, duplicate slot or absent selector cannot produce a partial archive", () => {
  assert.throws(() => buildRaidArchive(current, ready, lineups.slice(1)), /lineup/);
  const bad = structuredClone(lineups);
  bad[0].slots.find((s) => s.tier === "M3").tier = "M1";
  assert.throws(() => buildRaidArchive(current, ready, bad), /lineup/);
  assert.throws(() => buildRaidArchive(0, ready, lineups), /current season/);
});
