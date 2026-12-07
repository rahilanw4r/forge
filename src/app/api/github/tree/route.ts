import { NextResponse } from "next/server";
import { githubFetch } from "@/lib/github-auth";

type GitHubTreeItem = {
  path?: string;
  sha?: string;
  size?: number;
  type: string;
};

type GitHubTreeResponse = {
  tree?: GitHubTreeItem[];
};

export async function GET(request: Request) {
  const url = new URL(request.url);
  const repo = url.searchParams.get("repo") || "";
  const branch = url.searchParams.get("branch") || "HEAD";
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) {
    return NextResponse.json({ error: "Invalid repository." }, { status: 400 });
  }
  const response = await githubFetch(`/repos/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`);
  if (!response.ok) return new NextResponse(await response.text(), { status: response.status });
  const data = (await response.json()) as GitHubTreeResponse;
  const tree = (data.tree || [])
    .filter((item) => item.type === "blob" && typeof item.path === "string" && typeof item.sha === "string")
    .map((item) => ({ path: item.path as string, sha: item.sha as string, size: item.size }));
  return NextResponse.json({ tree });
}
