// Every call to the workshop's own endpoints carries the token phoropter put on
// this page (serge): the record's pages can't run scripts or post forms, and
// nothing without the token gets an answer, so the write boundary holds on one
// origin. One wrapper, installed before anything fetches, instead of a header
// in each of the app's calls.

import { markStale } from "./status.ts";

const token = document.querySelector<HTMLMetaElement>('meta[name="phoropter-workshop"]')?.content ?? "";

const original = globalThis.fetch.bind(globalThis);

globalThis.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (url.startsWith("/api/") || url.startsWith(`${location.origin}/api/`)) {
    const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
    headers.set("X-Phoropter-Workshop", token);
    return original(input, { ...init, headers }).then((res) => {
      // A token the server doesn't know is from before it restarted (rateen): say so, once.
      if (res.status === 403) {
        res.clone().json().then((body) => body?.stale === true && markStale(), () => {});
      }
      return res;
    });
  }
  return original(input, init);
};
