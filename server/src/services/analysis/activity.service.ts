
export interface CommitRecord {
  sha: string;
  message: string;
  author: string;
  date: string | null;
  url: string;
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

export function analyzeActivity(
  commits: CommitRecord[]
): ActivityAnalysis {
  const dailyCounts = new Map<string, number>();
  const weeklyCounts = new Map<string, number>();
  const contributorCounts = new Map<string, number>();

  const validCommits = commits.filter((commit) => {
    return commit.date !== null &&
      !Number.isNaN(Date.parse(commit.date));
  });

  for (const commit of validCommits) {
    const date = new Date(commit.date!);
    const day = date.toISOString().slice(0, 10);

    const weekDate = new Date(date);
    weekDate.setUTCHours(0, 0, 0, 0);

    const dayOfWeek = weekDate.getUTCDay() || 7;
    weekDate.setUTCDate(weekDate.getUTCDate() - dayOfWeek + 1);

    const week = weekDate.toISOString().slice(0, 10);

    dailyCounts.set(day, (dailyCounts.get(day) ?? 0) + 1);
    weeklyCounts.set(week, (weeklyCounts.get(week) ?? 0) + 1);

    const author = commit.author.trim() || "Unknown";
    contributorCounts.set(
      author,
      (contributorCounts.get(author) ?? 0) + 1
    );
  }

  const dailyActivity = [...dailyCounts.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({
      date,
      commits: count
    }));

  const weeklyActivity = [...weeklyCounts.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([week, count]) => ({
      week,
      commits: count
    }));

  const contributors = [...contributorCounts.entries()]
    .sort(([, a], [, b]) => b - a)
    .map(([author, count]) => ({
      author,
      commits: count
    }));

  const totalCommits = validCommits.length;
  const activeDays = dailyActivity.length;

  const observedWeeks =
    weeklyActivity.length > 0
      ? (
          (
            Date.parse(weeklyActivity[weeklyActivity.length - 1].week) -
            Date.parse(weeklyActivity[0].week)
          ) / (7 * 24 * 60 * 60 * 1000)
        ) + 1
      : 0;

  return {
    totalCommits,
    activeDays,
    averageCommitsPerDay:
      activeDays > 0
        ? Number((totalCommits / activeDays).toFixed(2))
        : 0,
    observedWeeks,
    dailyActivity,
    weeklyActivity,
    contributors
  };
}