import { CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";

interface DashboardHeaderProps {
  apiStatus: "loading" | "online" | "offline";
}

export function DashboardHeader({ apiStatus }: DashboardHeaderProps) {
  const statusConfig = {
    loading: {
      label: "A verificar API",
      icon: LoaderCircle,
      className: "status-loading"
    },
    online: {
      label: "API operacional",
      icon: CircleCheck,
      className: "status-online"
    },
    offline: {
      label: "API indisponível",
      icon: CircleAlert,
      className: "status-offline"
    }
  };

  const currentStatus = statusConfig[apiStatus];
  const StatusIcon = currentStatus.icon;

  return (
    <header className="dashboard-header">
      <div>
        <span className="breadcrumb">Workspace / Overview</span>
        <h1>Dashboard</h1>
      </div>

      <div className={`api-status ${currentStatus.className}`}>
        <StatusIcon size={15} />
        <span>{currentStatus.label}</span>
      </div>
    </header>
  );
}
