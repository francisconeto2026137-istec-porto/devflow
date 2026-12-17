
export interface HealthResponse {
  status: string;
  service: string;
}

export interface GitHubRepository {
  id: number;
  name: string;
  fullName: string;
  description: string | null;
  htmlUrl: string;
  private: boolean;
  fork: boolean;
  language: string | null;
  stars: number;
  forks: number;
  openIssues: number;
  defaultBranch: string;
  createdAt: string;
  updatedAt: string;
  pushedAt: string | null;
  owner: {
    login: string;
    avatarUrl: string;
  };
}

interface RepositoryResponse {
  repository: GitHubRepository;
}

export async function getApiHealth(): Promise<HealthResponse> {
  const response = await fetch("/api/health");

  if (!response.ok) {
    throw new Error("Unable to contact the API.");
  }

  return response.json() as Promise<HealthResponse>;
}

export async function analyzeRepository(
  url: string
): Promise<GitHubRepository> {
  const response = await fetch("/api/repositories", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ url }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error ?? "Unable to retrieve repository information."
    );
  }

  return (data as RepositoryResponse).repository;
}
