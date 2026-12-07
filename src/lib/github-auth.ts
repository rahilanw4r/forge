import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const SESSION_COOKIE = "forge_github_session";
const STATE_COOKIE = "forge_github_oauth_state";
const SESSION_AGE = 60 * 60 * 24 * 7;

function secret() {
  const value = process.env.GITHUB_SESSION_SECRET;
  if (!value || value.length < 32) throw new Error("GITHUB_SESSION_SECRET must be set to a random value of at least 32 characters.");
  return value;
}

function encryptionKey() {
  return createHash("sha256").update(secret()).digest();
}

export function configured() {
  return Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET && process.env.GITHUB_SESSION_SECRET);
}

export function createOAuthState() {
  return randomBytes(32).toString("hex");
}

export async function setOAuthState(state: string) {
  (await cookies()).set(STATE_COOKIE, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });
}

export async function consumeOAuthState(state: string) {
  const jar = await cookies();
  const expected = jar.get(STATE_COOKIE)?.value;
  jar.delete(STATE_COOKIE);
  if (!expected || !state) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(state);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function setGitHubSession(token: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify({ token, exp: Date.now() + SESSION_AGE * 1000 }), "utf8"),
    cipher.final(),
  ]);
  const value = [
    iv.toString("base64url"),
    encrypted.toString("base64url"),
    cipher.getAuthTag().toString("base64url"),
  ].join(".");

  (await cookies()).set(SESSION_COOKIE, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_AGE,
  });
}

export async function clearGitHubSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function getGitHubToken() {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!value) return null;
  const [ivValue, encryptedValue, tagValue] = value.split(".");
  if (!ivValue || !encryptedValue || !tagValue) return null;

  try {
    const decipher = createDecipheriv(
      "aes-256-gcm",
      encryptionKey(),
      Buffer.from(ivValue, "base64url"),
    );
    decipher.setAuthTag(Buffer.from(tagValue, "base64url"));
    const plaintext = Buffer.concat([
      decipher.update(Buffer.from(encryptedValue, "base64url")),
      decipher.final(),
    ]).toString("utf8");
    const session = JSON.parse(plaintext) as { token?: unknown; exp?: unknown };
    if (typeof session.token !== "string" || typeof session.exp !== "number" || session.exp <= Date.now()) return null;
    return session.token;
  } catch {
    return null;
  }
}

export async function githubFetch(path: string, init: RequestInit = {}) {
  const token = await getGitHubToken();
  if (!token) {
    return new Response(JSON.stringify({ error: "Connect your GitHub account first." }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
  return fetch("https://api.github.com" + path, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init.headers || {}),
    },
    cache: "no-store",
  });
}
