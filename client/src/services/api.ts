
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

export interface DailyActivity {
  date: string;
  commits: number;
}

export interface WeeklyActivity {
  week: string;
  commits: number;
}

export interface ContributorActivity {
  author: string;
  commits: number;
}

export interface ActivityAnalysis {
  totalCommits: number;
  activeDays: number;
  averageCommitsPerDay: number;
  observedWeeks: number;
  dailyActivity: DailyActivity[];
  weeklyActivity: WeeklyActivity[];
  contributors: ContributorActivity[];
}

export interface FileChurn {
  filename: string;
  changes: number;
  additions: number;
  deletions: number;
  commits: number;
}

export interface MaintenanceDimension {
  score: number;
  weight: number;
  weightedScore: number;
  description: string;
}

export interface MaintenanceAnalysis {
  score: number;
  confidence: "low" | "medium" | "high";
  dimensions: {
    activity: MaintenanceDimension;
    contributors: MaintenanceDimension;
    fileChurn: MaintenanceDimension;
  };
  limitations: string[];
}

export interface RepositoryAnalysis {
  repository: string;
  analyzedCommits: number;
  analyzedFileCommits: number;
  analysis: ActivityAnalysis;
  fileChurn: FileChurn[];
  maintenance: MaintenanceAnalysis;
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

export async function getRepositoryAnalysis(
  owner: string,
  repo: string
): Promise<RepositoryAnalysis> {
  const response = await fetch(
    `/api/repositories/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/analysis`
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error ?? "Unable to analyse repository."
    );
  }

  return data as RepositoryAnalysis;
}
