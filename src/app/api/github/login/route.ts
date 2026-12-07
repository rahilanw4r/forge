import { NextResponse } from "next/server";
import { configured, createOAuthState, setOAuthState } from "@/lib/github-auth";

export async function GET(request: Request) {
  if (!configured()) return NextResponse.json({ error: "GitHub OAuth is not configured. Add GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET and GITHUB_SESSION_SECRET to Netlify environment variables." }, { status: 503 });
  const state = createOAuthState();
  await setOAuthState(state);
  const url = new URL("https://github.com/login/oauth/authorize");
  url.searchParams.set("client_id", process.env.GITHUB_CLIENT_ID!);
  url.searchParams.set("redirect_uri", new URL("/api/github/callback", request.url).toString());
  url.searchParams.set("scope", "repo read:user");
  url.searchParams.set("state", state);
  return NextResponse.redirect(url);
}
