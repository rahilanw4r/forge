import { NextResponse } from "next/server";
import { githubFetch } from "@/lib/github-auth";

type GitHubRepository = {
  id: number;
  full_name: string;
  name: string;
  private: boolean;
  default_branch: string;
  description: string | null;
  updated_at: string;
};

export async function GET() {
  const response = await githubFetch("/user/repos?sort=updated&per_page=100&affiliation=owner,collaborator,organization_member");
  if (!response.ok) return new NextResponse(await response.text(), { status: response.status });
  const repos = (await response.json()) as GitHubRepository[];
  return NextResponse.json(repos.map((repo) => ({
    id: repo.id,
    full_name: repo.full_name,
    name: repo.name,
    private: repo.private,
    default_branch: repo.default_branch,
    description: repo.description,
    updated_at: repo.updated_at,
  })));
}

export async function POST(request: Request) {
  const body: { name?: unknown; description?: unknown; private?: unknown } = await request.json();
  const name = String(body.name || "").trim();
  if (!/^[A-Za-z0-9._-]{1,100}$/.test(name)) {
    return NextResponse.json({ error: "Use a repository name containing letters, numbers, dots, underscores or hyphens." }, { status: 400 });
  }
  const response = await githubFetch("/user/repos", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name,
      description: String(body.description || ""),
      private: body.private !== false,
      auto_init: true,
    }),
  });
  const result = (await response.json()) as GitHubRepository & { message?: string };
  if (!response.ok) {
    return NextResponse.json({ error: result.message || "Could not create repository." }, { status: response.status });
  }
  return NextResponse.json({
    id: result.id,
    full_name: result.full_name,
    name: result.name,
    private: result.private,
    default_branch: result.default_branch,
  });
}
