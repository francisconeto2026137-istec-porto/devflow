
import { useEffect, useState } from "react";
import {
  Star,
  GitFork,
  ExternalLink,
  Code2,
  GitBranch,
  Activity,
  Users,
  FileCode2,
  AlertTriangle
} from "lucide-react";

import { Sidebar } from "./components/layout/Sidebar";
import { DashboardHeader } from "./components/dashboard/DashboardHeader";
import { RepositorySearch } from "./components/dashboard/RepositorySearch";
import ActivityChart from "./components/dashboard/ActivityChart";

import {
  getApiHealth,
  analyzeRepository,
  getRepositoryAnalysis,
  type GitHubRepository,
  type RepositoryAnalysis,
  type MaintenanceDimension
} from "./services/api";

import "./App.css";

type ApiStatus = "loading" | "online" | "offline";

function formatScore(score: number): string {
  return score.toFixed(1);
}

function getConfidenceLabel(confidence: string): string {
  switch (confidence) {
    case "high":
      return "High confidence";
    case "medium":
      return "Medium confidence";
    default:
      return "Low confidence";
  }
}

function DimensionCard({
  title,
  dimension,
  icon
}: {
  title: string;
  dimension: MaintenanceDimension;
  icon: React.ReactNode;
}) {
  return (
    <article className="dimension-card">
      <div className="dimension-header">
        <span className="dimension-icon">{icon}</span>
        <span className="dimension-weight">
          {dimension.weight}% weight
        </span>
      </div>

      <h4>{title}</h4>

      <div className="dimension-score">
        {formatScore(dimension.score)}
        <span>/100</span>
      </div>

      <div className="score-progress">
        <div
          className="score-progress-fill"
          style={{
            width: `${Math.min(100, Math.max(0, dimension.score))}%`
          }}
        />
      </div>

      <p>{dimension.description}</p>
    </article>
  );
}

function App() {
  const [apiStatus, setApiStatus] = useState<ApiStatus>("loading");
  const [repository, setRepository] = useState<GitHubRepository | null>(null);
  const [analysis, setAnalysis] = useState<RepositoryAnalysis | null>(null);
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
    setAnalysis(null);

    try {
      const repositoryResult = await analyzeRepository(url);

      setRepository(repositoryResult);

      const analysisResult = await getRepositoryAnalysis(
        repositoryResult.owner.login,
        repositoryResult.name
      );

      setAnalysis(analysisResult);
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

  const topContributors = analysis
    ? [...analysis.analysis.contributors]
        .sort((a, b) => b.commits - a.commits)
        .slice(0, 5)
    : [];

  const topContributorsTotal = topContributors.reduce(
    (total, contributor) => total + contributor.commits,
    0
  );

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
              <strong>Repository analysis failed</strong>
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

          {analysis && (
            <section className="analysis-section">
              <div className="analysis-section-heading">
                <div>
                  <span className="eyebrow">ANALYSIS RESULTS</span>
                  <h2>Maintenance overview</h2>
                  <p>
                    Based on {analysis.analyzedCommits.toLocaleString("en-US")} commits
                    and {analysis.analyzedFileCommits.toLocaleString("en-US")} analysed file commits.
                  </p>
                </div>

                <span className={`confidence-badge confidence-${analysis.maintenance.confidence}`}>
                  {getConfidenceLabel(analysis.maintenance.confidence)}
                </span>
              </div>

              <div className="maintenance-score-card">
                <div>
                  <span className="eyebrow">MAINTENANCE SCORE</span>

                  <div className="maintenance-score">
                    {formatScore(analysis.maintenance.score)}
                    <span>/100</span>
                  </div>

                  <p>
                    Heuristic indicator based on activity,
                    contributor distribution and file changes.
                  </p>
                </div>

                <div className="maintenance-score-visual">
                  <Activity size={34} />
                </div>
              </div>

              <div className="analysis-dimensions">
                <DimensionCard
                  title="Activity"
                  dimension={analysis.maintenance.dimensions.activity}
                  icon={<Activity size={17} />}
                />

                <DimensionCard
                  title="Contributors"
                  dimension={analysis.maintenance.dimensions.contributors}
                  icon={<Users size={17} />}
                />

                <DimensionCard
                  title="File churn"
                  dimension={analysis.maintenance.dimensions.fileChurn}
                  icon={<FileCode2 size={17} />}
                />
              </div>

              <div className="activity-summary">
                <div className="section-heading">
                  <h2>Activity summary</h2>
                  <p>Observed repository activity.</p>
                </div>

                <div className="activity-summary-grid">
                  <div>
                    <span>Total commits</span>
                    <strong>
                      {analysis.analysis.totalCommits.toLocaleString("en-US")}
                    </strong>
                  </div>

                  <div>
                    <span>Active days</span>
                    <strong>
                      {analysis.analysis.activeDays.toLocaleString("en-US")}
                    </strong>
                  </div>

                  <div>
                    <span>Observed weeks</span>
                    <strong>
                      {analysis.analysis.observedWeeks.toLocaleString("en-US")}
                    </strong>
                  </div>

                  <div>
                    <span>Commits per active day</span>
                    <strong>
                      {analysis.analysis.averageCommitsPerDay}
                    </strong>
                  </div>
                </div>
              </div>

              <ActivityChart
                data={analysis.analysis.weeklyActivity}
              />

              <section className="contributors-section">
                <div className="section-heading">
                  <h2>Top contributors</h2>
                  <p>Most active contributors by commit count.</p>
                </div>

                {topContributors.length > 0 ? (
                  <div className="contributors-list">
                    {topContributors.map((contributor, index) => {
                      const percentage =
                        topContributorsTotal > 0
                          ? (contributor.commits / topContributorsTotal) * 100
                          : 0;

                      return (
                        <article
                          className="contributor-row"
                          key={`${contributor.author}-${index}`}
                        >
                          <div className="contributor-rank">
                            {String(index + 1).padStart(2, "0")}
                          </div>

                          <div className="contributor-info">
                            <strong>{contributor.author}</strong>

                            <div className="contributor-progress">
                              <div
                                className="contributor-progress-fill"
                                style={{ width: `${percentage}%` }}
                              />
                            </div>
                          </div>

                          <div className="contributor-stats">
                            <strong>
                              {contributor.commits.toLocaleString("en-US")}
                            </strong>
                            <span>commits</span>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <div className="contributors-empty">
                    <Users size={20} />
                    <p>No contributor data available for this analysis.</p>
                  </div>
                )}
              </section>

              <div className="analysis-limitations">
                <div className="limitations-heading">
                  <AlertTriangle size={17} />
                  <h3>Analysis limitations</h3>
                </div>

                <p>
                  The Maintenance Score is a heuristic indicator.
                  It does not measure absolute code quality.
                </p>

                <ul>
                  {analysis.maintenance.limitations.map((limitation, index) => (
                    <li key={`${index}-${limitation}`}>
                      {limitation}
                    </li>
                  ))}
                </ul>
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
                <GitBranch size={20} className="loading-icon" />
              </span>

              <p>
                Retrieving repository information and analysing codebase activity...
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;