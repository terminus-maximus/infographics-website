/// <reference types="astro/client" />

interface Window {
  turnstile?: {
    reset: () => void;
    render: (container: HTMLElement, options: {
      sitekey: string;
      callback: (token: string) => void;
      "error-callback": () => void;
      "expired-callback": () => void;
      "timeout-callback": () => void;
    }) => string | undefined;
  };
}
