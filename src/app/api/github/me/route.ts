import { NextResponse } from "next/server";
import { githubFetch } from "@/lib/github-auth";
export async function GET() {
  const response = await githubFetch("/user");
  if (!response.ok) return new NextResponse(await response.text(), { status: response.status });
  const user = await response.json();
  return NextResponse.json({ login: user.login, name: user.name, avatar_url: user.avatar_url });
}
export async function DELETE() {
  const { clearGitHubSession } = await import("@/lib/github-auth");
  await clearGitHubSession();
  return NextResponse.json({ ok: true });
}
