import { NextResponse } from "next/server";
import { githubFetch } from "@/lib/github-auth";
export async function GET(request: Request) {
  const url = new URL(request.url);
  const repo = url.searchParams.get("repo") || "";
  const branch = url.searchParams.get("branch") || "HEAD";
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return NextResponse.json({ error: "Invalid repository." }, { status: 400 });
  const response = await githubFetch(`/repos/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`);
  if (!response.ok) return new NextResponse(await response.text(), { status: response.status });
  const data = await response.json();
  return NextResponse.json({ tree: (data.tree || []).filter((item: any) => item.type === "blob").map((item: any) => ({ path: item.path, sha: item.sha, size: item.size })) });
}
