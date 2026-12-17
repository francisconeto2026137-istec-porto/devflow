import {
  Activity,
  LayoutDashboard,
  GitBranch,
  Settings,
  Code2
} from "lucide-react";

export function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-icon">
          <Activity size={19} />
        </div>

        <span>devflow</span>
      </div>

      <div className="sidebar-section">
        <span className="sidebar-label">WORKSPACE</span>

        <nav className="sidebar-nav">
          <a className="nav-item active" href="#">
            <LayoutDashboard size={17} />
            <span>Dashboard</span>
          </a>

          <a className="nav-item" href="#">
            <GitBranch size={17} />
            <span>Repositories</span>
          </a>
        </nav>
      </div>

      <div className="sidebar-bottom">
        <a
          className="nav-item"
          href="https://github.com"
          target="_blank"
          rel="noreferrer"
        >
          <Code2 size={17} />
          <span>GitHub</span>
        </a>

        <a className="nav-item" href="#">
          <Settings size={17} />
          <span>Settings</span>
        </a>

        <div className="sidebar-version">
          DEVFLOW <span>v0.1.0</span>
        </div>
      </div>
    </aside>
  );
}
