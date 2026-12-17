
import { useEffect, useState } from "react";
import {
  Star,
  GitFork,
  ExternalLink,
  Code2,
  GitBranch
} from "lucide-react";

import { Sidebar } from "./components/layout/Sidebar";
import { DashboardHeader } from "./components/dashboard/DashboardHeader";
import { RepositorySearch } from "./components/dashboard/RepositorySearch";

import {
  getApiHealth,
  analyzeRepository,
  type GitHubRepository
} from "./services/api";

import "./App.css";

type ApiStatus = "loading" | "online" | "offline";

function App() {
  const [apiStatus, setApiStatus] = useState<ApiStatus>("loading");
  const [repository, setRepository] = useState<GitHubRepository | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function checkApi() {
      try {
        const response = await getApiHealth();

        if (active) {
          setApiStatus(response.status === "ok" ? "online" : "offline");
        }
      } catch {
        if (active) {
          setApiStatus("offline");
        }
      }
    }

    checkApi();

    return () => {
      active = false;
    };
  }, []);

  async function handleAnalyze(url: string) {
    setLoading(true);
    setError(null);
    setRepository(null);

    try {
      const result = await analyzeRepository(url);
      setRepository(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app-shell">
      <Sidebar />

      <main className="main-content">
        <DashboardHeader apiStatus={apiStatus} />

        <div className="dashboard-content">
          <div className="welcome-section">
            <span className="eyebrow">REPOSITORY INTELLIGENCE</span>

            <h2>
              Understand your codebase.
              <br />
              <span>Measure what matters.</span>
            </h2>

            <p>
              Analyse repository activity, contributor patterns
              and codebase maintenance.
            </p>
          </div>

          <RepositorySearch
            loading={loading}
            onAnalyze={handleAnalyze}
          />

          {error && (
            <div className="repository-error" role="alert">
              <strong>Repository lookup failed</strong>
              <p>{error}</p>
            </div>
          )}

          {repository && (
            <section className="repository-result">
              <div className="repository-result-header">
                <div className="repository-owner">
                  <img
                    src={repository.owner.avatarUrl}
                    alt={`${repository.owner.login} avatar`}
                  />

                  <div>
                    <span className="eyebrow">GITHUB REPOSITORY</span>
                    <h3>{repository.fullName}</h3>
                  </div>
                </div>

                <a
                  href={repository.htmlUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="repository-external-link"
                  aria-label="Open repository on GitHub"
                >
                  <ExternalLink size={16} />
                </a>
              </div>

              <p className="repository-description">
                {repository.description || "No description available."}
              </p>

              <div className="repository-metadata">
                <span>
                  <Star size={15} />
                  {repository.stars.toLocaleString("en-US")} stars
                </span>

                <span>
                  <GitFork size={15} />
                  {repository.forks.toLocaleString("en-US")} forks
                </span>

                <span>
                  <Code2 size={15} />
                  {repository.language || "Unknown"}
                </span>

                <span>
                  <GitBranch size={15} />
                  {repository.defaultBranch}
                </span>
              </div>

              <div className="repository-footer">
                <span>
                  Updated {new Date(repository.updatedAt).toLocaleDateString()}
                </span>

                <span>
                  {repository.openIssues.toLocaleString("en-US")} open issues
                </span>
              </div>
            </section>
          )}

          {!repository && !loading && !error && (
            <section className="empty-state">
              <div className="empty-state-icon">
                <GitBranch size={23} />
              </div>

              <h3>No repositories yet</h3>

              <p>
                Your analyzed repositories will appear here.
                Start by entering a GitHub repository.
              </p>
            </section>
          )}

          {loading && (
            <div className="loading-state">
              <span className="loading-icon-wrapper">
                <GitBranch size={20} />
              </span>
              <p>Retrieving repository information from GitHub...</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;