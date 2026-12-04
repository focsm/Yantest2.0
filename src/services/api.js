/**
 * Communication layer for the Google Apps Script Web App.
 *
 * Why it looks like this:
 *  - Apps Script cannot answer CORS preflight (OPTIONS) requests, so every call is a
 *    "simple request": POST with Content-Type text/plain and no custom headers.
 *  - The session token therefore travels in the JSON body, not an Authorization header.
 *  - Apps Script replies with a 302 to script.googleusercontent.com; fetch follows it
 *    and that final response carries Access-Control-Allow-Origin: *.
 *  - No cookies/credentials are sent (credentials: 'omit').
 */
const API_URL = import.meta.env.VITE_APPS_SCRIPT_URL;
const TOKEN_KEY = 'yx_session';

export class ApiError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

export const session = {
  get() {
    try { return JSON.parse(sessionStorage.getItem(TOKEN_KEY) || 'null'); } catch { return null; }
  },
  set(value) { sessionStorage.setItem(TOKEN_KEY, JSON.stringify(value)); },
  clear() { sessionStorage.removeItem(TOKEN_KEY); }
};

const listeners = new Set();
export function onUnauthenticated(fn) { listeners.add(fn); return () => listeners.delete(fn); }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Calls a backend action. `retries` retries network failures (not API errors).
 * `keepalive` lets the request finish even if the page is being hidden/closed.
 */
export async function api(action, payload = {}, { retries = 1, keepalive = false } = {}) {
  if (import.meta.env.VITE_DEMO_BACKEND === 'browser') return demoApi(action, payload);
  if (!API_URL) throw new ApiError('NOT_CONFIGURED', 'VITE_APPS_SCRIPT_URL is not set. See .env.example.');
  const token = session.get()?.token || '';
  const body = JSON.stringify({ action, token, payload });
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body,
        redirect: 'follow',
        credentials: 'omit',
        keepalive
      });
      if (!res.ok) throw new ApiError('NETWORK', `Server responded ${res.status}`);
      const json = await res.json();
      if (!json.ok) {
        const err = new ApiError(json.error?.code || 'ERROR', json.error?.message || 'Request failed');
        if (err.code === 'UNAUTHENTICATED') listeners.forEach((fn) => fn(err));
        throw err;
      }
      return json.data;
    } catch (err) {
      if (err instanceof ApiError && err.code !== 'NETWORK') throw err;
      lastErr = err;
      if (attempt < retries) await sleep(600 * 2 ** attempt);
    }
  }
  throw new ApiError('NETWORK', 'Could not reach the server. Check your connection and try again.' + (lastErr?.message ? '' : ''));
}

/** Demo build only: the real backend code runs in the browser against simulated Sheets. */
async function demoApi(action, payload) {
  const { demoCall } = await import('./demoBackend.js');
  const json = await demoCall(JSON.stringify({ action, token: session.get()?.token || '', payload }));
  if (!json.ok) {
    const err = new ApiError(json.error?.code || 'ERROR', json.error?.message || 'Request failed');
    if (err.code === 'UNAUTHENTICATED') listeners.forEach((fn) => fn(err));
    throw err;
  }
  return json.data;
}
