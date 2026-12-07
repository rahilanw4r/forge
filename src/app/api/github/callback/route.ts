import { NextResponse } from "next/server";
import { configured, consumeOAuthState, setGitHubSession } from "@/lib/github-auth";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (!configured() || !code || !state || !(await consumeOAuthState(state))) {
    return NextResponse.redirect(new URL("/?github=oauth_error", request.url));
  }
  try {
    const response = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ client_id: process.env.GITHUB_CLIENT_ID, client_secret: process.env.GITHUB_CLIENT_SECRET, code }),
      cache: "no-store",
    });
    const data = await response.json();
    if (!response.ok || !data.access_token) throw new Error(data.error_description || "GitHub token exchange failed.");
    await setGitHubSession(data.access_token);
    return NextResponse.redirect(new URL("/?github=connected", request.url));
  } catch {
    return NextResponse.redirect(new URL("/?github=oauth_error", request.url));
  }
}
