import { Search, ArrowUpRight } from "lucide-react";

export function RepositorySearch() {
  return (
    <section className="repository-section">
      <div className="section-heading">
        <div>
          <h2>Analyze a repository</h2>
          <p>
            Introduz um repositório público do GitHub para começar.
          </p>
        </div>
      </div>

      <form className="repository-form" onSubmit={(event) => event.preventDefault()}>
        <Search size={18} />

        <input
          type="url"
          placeholder="https://github.com/owner/repository"
          aria-label="URL do repositório GitHub"
          disabled
        />

        <button type="submit" disabled>
          Analyze
          <ArrowUpRight size={16} />
        </button>
      </form>

      <p className="form-hint">
        A análise de repositórios será ativada na próxima etapa.
      </p>
    </section>
  );
}