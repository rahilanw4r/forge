import { NextResponse } from "next/server";
import { githubFetch } from "@/lib/github-auth";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const repo = url.searchParams.get("repo") || "";
  const path = url.searchParams.get("path") || "";
  const branch = url.searchParams.get("branch") || "HEAD";
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !path || path.split("/").includes("..")) return NextResponse.json({ error: "Invalid repository or file path." }, { status: 400 });
  const response = await githubFetch(`/repos/${repo}/contents/${path.split("/").map(encodeURIComponent).join("/")}?ref=${encodeURIComponent(branch)}`);
  if (!response.ok) return new NextResponse(await response.text(), { status: response.status });
  const data = await response.json();
  if (Array.isArray(data) || data.type !== "file" || !data.content) return NextResponse.json({ error: "This item is not a readable text file." }, { status: 400 });
  return NextResponse.json({ path, sha: data.sha, content: Buffer.from(data.content, "base64").toString("utf8"), size: data.size });
}

export async function PUT(request: Request) {
  const body = await request.json();
  const repo = String(body.repo || "");
  const path = String(body.path || "");
  const branch = String(body.branch || "HEAD");
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !path || path.split("/").includes("..") || typeof body.content !== "string") return NextResponse.json({ error: "Invalid save request." }, { status: 400 });
  const current = await githubFetch(`/repos/${repo}/contents/${path.split("/").map(encodeURIComponent).join("/")}?ref=${encodeURIComponent(branch)}`);
  if (!current.ok) return new NextResponse(await current.text(), { status: current.status });
  const file = await current.json();
  const response = await githubFetch(`/repos/${repo}/contents/${path.split("/").map(encodeURIComponent).join("/")}`, {
    method: "PUT", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: `Forge: update ${path}`, content: Buffer.from(body.content, "utf8").toString("base64"), sha: file.sha, branch }),
  });
  const result = await response.json();
  if (!response.ok) return NextResponse.json({ error: result.message || "GitHub save failed." }, { status: response.status });
  return NextResponse.json({ ok: true, commit: result.commit?.sha, sha: result.content?.sha });
}
