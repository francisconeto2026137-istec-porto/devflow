
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip
} from "recharts";

import type { WeeklyActivity } from "../../services/api";

interface ActivityChartProps {
  data: WeeklyActivity[];
}

function formatWeek(week: string): string {
  const date = new Date(`${week}T00:00:00Z`);

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    timeZone: "UTC"
  });
}

function ActivityChartRenderer({ data }: ActivityChartProps) {
  const chartData = data.map((item) => ({
    week: formatWeek(item.week),
    commits: item.commits
  }));

  return (
    <section className="activity-chart-section">
      <div className="section-heading">
        <h2>Weekly commit activity</h2>
        <p>Commit distribution across observed weeks.</p>
      </div>

      {chartData.length === 0 ? (
        <div className="chart-empty-state">
          No weekly activity data available.
        </div>
      ) : (
        <div className="activity-chart">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
            >
              <defs>
                <linearGradient
                  id="activityGradient"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor="#5689d5" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#5689d5" stopOpacity={0.01} />
                </linearGradient>
              </defs>

              <CartesianGrid
                stroke="#252b35"
                strokeDasharray="3 3"
                vertical={false}
              />

              <XAxis
                dataKey="week"
                tick={{ fill: "#858d9a", fontSize: 10 }}
                axisLine={{ stroke: "#303641" }}
                tickLine={false}
                minTickGap={25}
              />

              <YAxis
                allowDecimals={false}
                tick={{ fill: "#858d9a", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />

              <Tooltip
                contentStyle={{
                  background: "#151a22",
                  border: "1px solid #303641",
                  borderRadius: "5px",
                  color: "#e7eaf0",
                  fontSize: "11px"
                }}
                labelStyle={{ color: "#9299a6" }}
                formatter={(value) => [value, "Commits"]}
                labelFormatter={(label) => `Week of ${label}`}
              />

              <Area
                type="monotone"
                dataKey="commits"
                stroke="#5689d5"
                strokeWidth={2}
                fill="url(#activityGradient)"
                activeDot={{
                  r: 4,
                  fill: "#8db5ff",
                  stroke: "#11151b",
                  strokeWidth: 2
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

export default ActivityChartRenderer;
