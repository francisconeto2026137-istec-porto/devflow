
import { useState, type FormEvent } from "react";
import { Search, ArrowUpRight, LoaderCircle } from "lucide-react";

interface RepositorySearchProps {
  loading: boolean;
  onAnalyze: (url: string) => Promise<void>;
}

export function RepositorySearch({
  loading,
  onAnalyze
}: RepositorySearchProps) {
  const [url, setUrl] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!url.trim() || loading) return;

    await onAnalyze(url.trim());
  }

  return (
    <section className="repository-section">
      <div className="section-heading">
        <div>
          <h2>Analyze a repository</h2>
          <p>
            Enter a public GitHub repository to retrieve its information.
          </p>
        </div>
      </div>

      <form className="repository-form" onSubmit={handleSubmit}>
        <Search size={18} />

        <input
          type="url"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          placeholder="https://github.com/owner/repository"
          aria-label="GitHub repository URL"
          required
          disabled={loading}
        />

        <button type="submit" disabled={loading || !url.trim()}>
          {loading ? (
            <>
              <LoaderCircle size={16} className="loading-icon" />
              Analyzing
            </>
          ) : (
            <>
              Analyze
              <ArrowUpRight size={16} />
            </>
          )}
        </button>
      </form>

      <p className="form-hint">
        Currently supporting public GitHub repositories.
      </p>
    </section>
  );
}