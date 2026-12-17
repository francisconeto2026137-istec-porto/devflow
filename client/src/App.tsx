import { useEffect, useState } from "react";
import { Sidebar } from "./components/layout/Sidebar";
import { DashboardHeader } from "./components/dashboard/DashboardHeader";
import { RepositorySearch } from "./components/dashboard/RepositorySearch";
import { getApiHealth } from "./services/api";
import "./App.css";

type ApiStatus = "loading" | "online" | "offline";

function App() {
  const [apiStatus, setApiStatus] = useState<ApiStatus>("loading");

  useEffect(() => {
    let active = true;

    async function checkApi() {
      try {
        const response = await getApiHealth();

        if (active) {
          setApiStatus(
            response.status === "ok" ? "online" : "offline"
          );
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

          <RepositorySearch />

          <section className="empty-state">
            <div className="empty-state-icon">
              <GitBranchIcon />
            </div>

            <h3>No repositories yet</h3>

            <p>
              Os teus repositórios analisados aparecerão aqui.
              Começa por introduzir um repositório GitHub.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}

function GitBranchIcon() {
  return (
    <svg
      width="23"
      height="23"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="6" cy="3" r="2" />
      <circle cx="18" cy="6" r="2" />
      <circle cx="6" cy="21" r="2" />
      <path d="M6 5v14" />
      <path d="M18 8a6 6 0 0 1-6 6H6" />
    </svg>
  );
}

export default App;