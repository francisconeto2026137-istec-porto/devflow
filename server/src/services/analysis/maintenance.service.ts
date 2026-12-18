
import type { ActivityAnalysis } from "./activity.service.js";
import type { FileChurn } from "./file-churn.service.js";

export interface MaintenanceDimension {
  score: number;
  weight: number;
  weightedScore: number;
  description: string;
}

export interface MaintenanceAnalysis {
  score: number;
  confidence: "low" | "medium" | "high";
  dimensions: {
    activity: MaintenanceDimension;
    contributors: MaintenanceDimension;
    fileChurn: MaintenanceDimension;
  };
  limitations: string[];
}

interface MaintenanceInput {
  activity: ActivityAnalysis;
  fileChurn: FileChurn[];
  analyzedFileCommits: number;
}

function clamp(value: number, min = 0, max = 100): number {
  return Math.min(max, Math.max(min, value));
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function createDimension(
  score: number,
  weight: number,
  description: string
): MaintenanceDimension {
  const normalizedScore = round(clamp(score));

  return {
    score: normalizedScore,
    weight,
    weightedScore: round(normalizedScore * weight / 100),
    description
  };
}

function calculateActivityScore(activity: ActivityAnalysis): number {
  if (activity.totalCommits === 0 || activity.observedWeeks === 0) {
    return 0;
  }

  return clamp(
    (activity.weeklyActivity.length / activity.observedWeeks) * 100
  );
}

function calculateContributorScore(activity: ActivityAnalysis): number {
  const contributors = activity.contributors;

  if (contributors.length === 0) {
    return 0;
  }

  const total = contributors.reduce(
    (sum, contributor) => sum + contributor.commits,
    0
  );

  if (total === 0) {
    return 0;
  }

  const largestContribution = Math.max(
    ...contributors.map((contributor) => contributor.commits)
  );

  const concentration = largestContribution / total;

  return clamp((1 - concentration) * 100);
}

function calculateFileChurnScore(fileChurn: FileChurn[]): number {
  if (fileChurn.length === 0) {
    return 0;
  }

  const totalChanges = fileChurn.reduce(
    (sum, file) => sum + file.changes,
    0
  );

  if (totalChanges === 0) {
    return 0;
  }

  const largestFile = Math.max(
    ...fileChurn.map((file) => file.changes)
  );

  const concentration = largestFile / totalChanges;

  return clamp((1 - concentration) * 100);
}

export function analyzeMaintenance(
  input: MaintenanceInput
): MaintenanceAnalysis {
  const { activity, fileChurn, analyzedFileCommits } = input;

  const dimensions = {
    activity: createDimension(
      calculateActivityScore(activity),
      40,
      "Regularity of activity across observed weeks."
    ),
    contributors: createDimension(
      calculateContributorScore(activity),
      25,
      "Distribution of commits across contributors."
    ),
    fileChurn: createDimension(
      calculateFileChurnScore(fileChurn),
      35,
      "Distribution of code changes across files."
    )
  };

  const score = round(
    Object.values(dimensions).reduce(
      (sum, dimension) => sum + dimension.weightedScore,
      0
    )
  );

  const confidence: MaintenanceAnalysis["confidence"] =
    activity.totalCommits >= 200 && analyzedFileCommits >= 40
      ? "high"
      : activity.totalCommits >= 50 && analyzedFileCommits >= 20
        ? "medium"
        : "low";

  const limitations = [
    "The score is heuristic and does not measure absolute code quality.",
    "Activity is measured between the first and last observed commit weeks.",
    "Commit history is limited to the latest 500 commits.",
    "File churn is based on at most 50 commits.",
    "Contributor concentration does not necessarily indicate poor maintenance.",
    "High file change concentration is not necessarily a sign of poor maintenance."
  ];

  return {
    score,
    confidence,
    dimensions,
    limitations
  };
}