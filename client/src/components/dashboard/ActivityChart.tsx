
import { lazy, Suspense } from "react";
import type { WeeklyActivity } from "../../services/api";

const ActivityChartRenderer = lazy(
  () => import("./ActivityChartRenderer")
);

interface ActivityChartProps {
  data: WeeklyActivity[];
}

function ActivityChart({ data }: ActivityChartProps) {
  return (
    <Suspense
      fallback={
        <section className="activity-chart-section">
          <div className="section-heading">
            <h2>Weekly commit activity</h2>
            <p>Loading activity chart...</p>
          </div>

          <div className="chart-empty-state">
            Preparing chart...
          </div>
        </section>
      }
    >
      <ActivityChartRenderer data={data} />
    </Suspense>
  );
}

export default ActivityChart;
