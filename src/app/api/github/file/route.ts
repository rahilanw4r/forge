import { NextResponse } from "next/server";
import { githubFetch } from "@/lib/github-auth";

function validTarget(repo: string, path: string, branch: string) {
  return /^[\w.-]+\/[\w.-]+$/.test(repo) &&
    /^[\w./-]{1,200}$/.test(branch) && !branch.includes("..") &&
    path.length > 0 && path.length <= 500 &&
    !path.startsWith("/") && !path.includes("\\") &&
    !path.split("/").some(segment => !segment || segment === "." || segment === "..");
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const repo = url.searchParams.get("repo") || "";
  const path = url.searchParams.get("path") || "";
  const branch = url.searchParams.get("branch") || "HEAD";
  if (!validTarget(repo, path, branch)) {
    return NextResponse.json({ error: "Invalid repository, branch or file path." }, { status: 400 });
  }

  const response = await githubFetch(`/repos/${repo}/contents/${path.split("/").map(encodeURIComponent).join("/")}?ref=${encodeURIComponent(branch)}`);
  if (!response.ok) return new NextResponse(await response.text(), { status: response.status });
  const data = await response.json() as { type?: string; content?: string; encoding?: string; sha?: string; size?: number };
  if (data.type !== "file" || typeof data.content !== "string" || data.encoding !== "base64") {
    return NextResponse.json({ error: "This item is not a readable text file." }, { status: 400 });
  }
  return NextResponse.json({
    path,
    sha: data.sha,
    content: Buffer.from(data.content, "base64").toString("utf8"),
    size: data.size || 0,
  });
}

export async function PUT(request: Request) {
  try {
    const body = await request.json() as { repo?: unknown; path?: unknown; branch?: unknown; content?: unknown; message?: unknown };
    const repo = String(body.repo || "");
    const path = String(body.path || "");
    const branch = String(body.branch || "HEAD");
    if (!validTarget(repo, path, branch) || typeof body.content !== "string") {
      return NextResponse.json({ error: "Invalid save request." }, { status: 400 });
    }
    if (Buffer.byteLength(body.content, "utf8") > 500_000) {
      return NextResponse.json({ error: "Files larger than 500 KB cannot be saved from this editor." }, { status: 413 });
    }

    const encodedPath = path.split("/").map(encodeURIComponent).join("/");
    const current = await githubFetch(`/repos/${repo}/contents/${encodedPath}?ref=${encodeURIComponent(branch)}`);
    let sha: string | undefined;
    if (current.ok) {
      const file = await current.json() as { sha?: string; type?: string };
      if (file.type !== "file" || !file.sha) {
        return NextResponse.json({ error: "The target path is not an existing file." }, { status: 400 });
      }
      sha = file.sha;
    } else if (current.status !== 404) {
      return new NextResponse(await current.text(), { status: current.status });
    }

    const payload: { message: string; content: string; branch: string; sha?: string } = {
      message: typeof body.message === "string" && body.message.trim()
        ? body.message.trim().slice(0, 120)
        : `Forge: ${sha ? "update" : "create"} ${path}`,
      content: Buffer.from(body.content, "utf8").toString("base64"),
      branch,
    };
    if (sha) payload.sha = sha;

    const response = await githubFetch(`/repos/${repo}/contents/${encodedPath}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const result = await response.json() as { message?: string; commit?: { sha?: string }; content?: { sha?: string } };
    if (!response.ok) {
      return NextResponse.json({ error: result.message || "GitHub save failed." }, { status: response.status });
    }
    return NextResponse.json({ ok: true, created: !sha, commit: result.commit?.sha, sha: result.content?.sha });
  } catch {
    return NextResponse.json({ error: "Could not process the file save request." }, { status: 400 });
  }
}
