import { NextResponse } from "next/server";
import { githubFetch } from "@/lib/github-auth";

type TreeItem = { path?: string; sha?: string; size?: number; type: string };
type TreeResponse = { tree?: TreeItem[] };
type ContentResponse = { type?: string; content?: string; encoding?: string; size?: number; sha?: string };

const EXCLUDED = /(^|\/)(node_modules|\.next|\.git|dist|build|coverage|vendor|\.turbo)(\/|$)/i;
const BINARY = /\.(png|jpe?g|gif|webp|ico|pdf|zip|gz|mp4|mov|woff2?|ttf|otf|lockb|wasm|exe|dll|so|dylib)$/i;
const PRIORITY = /(^|\/)(package\.json|README\.md|tsconfig\.json|next\.config\.[^/]+|vite\.config\.[^/]+|\.env\.example|AGENTS\.md|CONTRIBUTING\.md)$/i;
const SOURCE = /\.(tsx?|jsx?|mjs|cjs|css|scss|mdx?|json|ya?ml|toml|html|sql|prisma|graphql|sh)$/i;

export async function POST(request: Request) {
  try {
    const body = await request.json() as { repo?: unknown; branch?: unknown };
    const repo = String(body.repo || "");
    const branch = String(body.branch || "HEAD");
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !/^[\w./-]{1,200}$/.test(branch) || branch.includes("..")) {
      return NextResponse.json({ error: "Invalid repository or branch." }, { status: 400 });
    }

    const treeResponse = await githubFetch(`/repos/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`);
    if (!treeResponse.ok) return new NextResponse(await treeResponse.text(), { status: treeResponse.status });
    const treeData = await treeResponse.json() as TreeResponse;
    const candidates = (treeData.tree || [])
      .filter((item): item is TreeItem & { path: string; sha: string } =>
        item.type === "blob" && typeof item.path === "string" && typeof item.sha === "string" &&
        !EXCLUDED.test(item.path) && !BINARY.test(item.path) && SOURCE.test(item.path) &&
        (typeof item.size !== "number" || item.size <= 45_000))
      .sort((a, b) => Number(PRIORITY.test(b.path)) - Number(PRIORITY.test(a.path)) || a.path.localeCompare(b.path));

    const selected = candidates.slice(0, 40);
    const files: Array<{ path: string; sha: string; size: number; content: string }> = [];
    let totalChars = 0;
    for (let i = 0; i < selected.length; i += 6) {
      const batch = selected.slice(i, i + 6);
      const results = await Promise.all(batch.map(async item => {
        const response = await githubFetch(`/repos/${repo}/contents/${item.path.split("/").map(encodeURIComponent).join("/")}?ref=${encodeURIComponent(branch)}`);
        if (!response.ok) return null;
        const data = await response.json() as ContentResponse;
        if (data.type !== "file" || data.encoding !== "base64" || typeof data.content !== "string") return null;
        try {
          const content = Buffer.from(data.content.replace(/\n/g, ""), "base64").toString("utf8");
          return { path: item.path, sha: data.sha || item.sha, size: data.size || item.size || content.length, content };
        } catch { return null; }
      }));
      for (const file of results) {
        if (!file || totalChars + file.content.length > 180_000) continue;
        files.push(file);
        totalChars += file.content.length;
      }
    }

    return NextResponse.json({
      repo,
      branch,
      files,
      totalFiles: candidates.length,
      includedFiles: files.length,
      truncated: candidates.length > files.length,
      contextLimitChars: 180_000,
    });
  } catch {
    return NextResponse.json({ error: "Could not build project context. Try reopening the repository." }, { status: 500 });
  }
}
