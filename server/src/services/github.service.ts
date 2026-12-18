
import { Octokit } from "@octokit/rest";
import { env } from "../config/env.js";

const octokit = new Octokit(
  env.GITHUB_TOKEN ? { auth: env.GITHUB_TOKEN } : {}
);

export class GitHubRepositoryUrlError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GitHubRepositoryUrlError";
  }
}

export async function getGitHubRepository(url: string) {
  let parsedUrl: URL;

  try {
    parsedUrl = new URL(url);
  } catch {
    throw new GitHubRepositoryUrlError("Invalid repository URL.");
  }

  if (
    parsedUrl.protocol !== "https:" ||
    parsedUrl.hostname !== "github.com" ||
    parsedUrl.username ||
    parsedUrl.password ||
    parsedUrl.search ||
    parsedUrl.hash
  ) {
    throw new GitHubRepositoryUrlError("URL must point to a GitHub repository.");
  }

  const segments = parsedUrl.pathname.split("/").filter(Boolean);

  if (segments.length !== 2) {
    throw new GitHubRepositoryUrlError(
      "URL must follow the format https://github.com/owner/repository."
    );
  }

  const [owner, rawRepo] = segments;
  const repo = rawRepo.replace(/\.git$/i, "");

  if (!owner || !repo) {
    throw new GitHubRepositoryUrlError("Repository owner or name is missing.");
  }

  const { data } = await octokit.rest.repos.get({
    owner,
    repo
  });

  return {
    id: data.id,
    name: data.name,
    fullName: data.full_name,
    description: data.description,
    htmlUrl: data.html_url,
    private: data.private,
    fork: data.fork,
    language: data.language,
    stars: data.stargazers_count,
    forks: data.forks_count,
    openIssues: data.open_issues_count,
    defaultBranch: data.default_branch,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    pushedAt: data.pushed_at,
    owner: {
      login: data.owner.login,
      avatarUrl: data.owner.avatar_url
    }
  };
}

export async function getGitHubCommits(owner: string, repo: string) {
  const commits = [];

  for (let page = 1; page <= 5; page++) {
    const { data } = await octokit.rest.repos.listCommits({
      owner,
      repo,
      per_page: 100,
      page
    });

    commits.push(
      ...data.map((item) => ({
        sha: item.sha,
        message: item.commit.message,
        author: item.author?.login ?? item.commit.author?.name ?? "Unknown",
        date: item.commit.author?.date ?? item.commit.committer?.date ?? null,
        url: item.html_url
      }))
    );

    if (data.length < 100) {
      break;
    }
  }

  return commits;
}