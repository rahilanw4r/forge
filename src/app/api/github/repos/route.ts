import { NextResponse } from "next/server";
import { githubFetch } from "@/lib/github-auth";
export async function GET() {
  const response = await githubFetch("/user/repos?sort=updated&per_page=100&affiliation=owner,collaborator,organization_member");
  if (!response.ok) return new NextResponse(await response.text(), { status: response.status });
  const repos = await response.json();
  return NextResponse.json(repos.map((repo: any) => ({ id: repo.id, full_name: repo.full_name, name: repo.name, private: repo.private, default_branch: repo.default_branch, description: repo.description, updated_at: repo.updated_at })));
}
