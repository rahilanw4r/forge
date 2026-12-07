import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const SESSION_COOKIE = "forge_github_session";
const STATE_COOKIE = "forge_github_oauth_state";
const SESSION_AGE = 60 * 60 * 24 * 7;

function secret() {
  const value = process.env.GITHUB_SESSION_SECRET;
  if (!value || value.length < 32) throw new Error("GITHUB_SESSION_SECRET must be set to a random value of at least 32 characters.");
  return value;
}
function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}
export function configured() {
  return Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET && process.env.GITHUB_SESSION_SECRET);
}
export function createOAuthState() { return randomBytes(32).toString("hex"); }
export async function setOAuthState(state: string) {
  (await cookies()).set(STATE_COOKIE, state, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 600 });
}
export async function consumeOAuthState(state: string) {
  const jar = await cookies();
  const expected = jar.get(STATE_COOKIE)?.value;
  jar.delete(STATE_COOKIE);
  if (!expected || !state) return false;\n  const a = Buffer.from(expected); const b = Buffer.from(state);\n  return a.length === b.length && timingSafeEqual(a, b);
}
export async function setGitHubSession(token: string) {
  const payload = Buffer.from(JSON.stringify({ token, exp: Date.now() + SESSION_AGE * 1000 })).toString("base64url");
  (await cookies()).set(SESSION_COOKIE, payload + "." + sign(payload), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: SESSION_AGE,
  });
}
export async function clearGitHubSession() {
  (await cookies()).delete(SESSION_COOKIE);
}
export async function getGitHubToken() {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!value) return null;
  const [payload, signature] = value.split(".");
  if (!payload || !signature) return null;
  const expected = sign(payload);
  const a = Buffer.from(signature), b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof session.token !== "string" || session.exp < Date.now()) return null;
    return session.token as string;
  } catch { return null; }
}
export async function githubFetch(path: string, init: RequestInit = {}) {
  const token = await getGitHubToken();
  if (!token) return new Response(JSON.stringify({ error: "Connect your GitHub account first." }), { status: 401, headers: { "Content-Type": "application/json" } });
  const response = await fetch("https://api.github.com" + path, {
    ...init,
    headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}`, "X-GitHub-Api-Version": "2022-11-28", ...(init.headers || {}) },
    cache: "no-store",
  });
  return response;
}
