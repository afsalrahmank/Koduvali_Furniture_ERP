import { DEMO_MODE } from "./config";

/** Hosts that must never be contacted while the demo is on. */
const isBackend = (host: string) => host === "demo.invalid" || /(^|\.)aibillo\.com$/.test(host) || /^aibillo-backend.*\.onrender\.com$/.test(host);

/**
 * In demo mode, answers every backend call from sample data in the browser.
 * Imported by lib/auth.ts so it is in place before any request is made.
 */
if (DEMO_MODE && typeof window !== "undefined" && !(window as { __kfDemo?: boolean }).__kfDemo) {
  (window as { __kfDemo?: boolean }).__kfDemo = true;
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = input instanceof Request ? input : null;
    const url = new URL(request ? request.url : String(input), window.location.origin);
    if (!isBackend(url.hostname)) return realFetch(input, init);
    const method = (init?.method || request?.method || "GET").toUpperCase();
    const raw = typeof init?.body === "string" ? init.body : request && method !== "GET" ? await request.clone().text() : "";
    let body = {};
    try { body = raw ? JSON.parse(raw) : {}; } catch { /* not JSON: treat as empty */ }
    const { handleDemoRequest } = await import("./server");
    const { status, json } = handleDemoRequest(method, url, body || {});
    return new Response(JSON.stringify(json), { status, headers: { "Content-Type": "application/json" } });
  };
}
