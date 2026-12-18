import { describe, expect, it } from "vitest";
import { analyzeMaintenance } from "../src/services/analysis/maintenance.service.js";
import type { ActivityAnalysis } from "../src/services/analysis/activity.service.js";
import type { FileChurn } from "../src/services/analysis/file-churn.service.js";

function createActivity(
  totalCommits: number,
  weeklyActivity: number[],
  contributors: number[],
  observedWeeks?: number
): ActivityAnalysis {
  return {
    totalCommits,
    activeDays: 10,
    averageCommitsPerDay: totalCommits / 10,
    observedWeeks: observedWeeks ?? weeklyActivity.length,
    dailyActivity: [],
    weeklyActivity: weeklyActivity.map((commits, index) => ({
      week: `2026-W${String(index + 1).padStart(2, "0")}`,
      commits
    })),
    contributors: contributors.map((commits, index) => ({
      author: `contributor-${index + 1}`,
      commits
    }))
  };
}

function createFileChurn(changes: number[]): FileChurn[] {
  return changes.map((value, index) => ({
    filename: `file-${index + 1}.ts`,
    changes: value,
    additions: value,
    deletions: 0,
    commits: 1
  }));
}

describe("analyzeMaintenance", () => {
  it("calculates a score between 0 and 100", () => {
    const result = analyzeMaintenance({
      activity: createActivity(100, [10, 10, 10, 10], [50, 50]),
      fileChurn: createFileChurn([100, 100, 100, 100]),
      analyzedFileCommits: 40
    });

    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });

  it("applies the correct dimension weights", () => {
    const result = analyzeMaintenance({
      activity: createActivity(100, [10, 10, 10], [50, 50]),
      fileChurn: createFileChurn([100, 100, 100]),
      analyzedFileCommits: 30
    });

    const dimensions = result.dimensions;

    expect(dimensions.activity.weight).toBe(40);
    expect(dimensions.contributors.weight).toBe(25);
    expect(dimensions.fileChurn.weight).toBe(35);

    const totalWeight = Object.values(dimensions).reduce(
      (sum, dimension) => sum + dimension.weight,
      0
    );

    expect(totalWeight).toBe(100);
  });

  it("calculates activity regularity using observed weeks", () => {
    const result = analyzeMaintenance({
      activity: createActivity(100, [10, 10, 10], [100], 6),
      fileChurn: createFileChurn([100, 100]),
      analyzedFileCommits: 20
    });

    expect(result.dimensions.activity.score).toBe(50);
  });

  it("returns low confidence when there is insufficient data", () => {
    const result = analyzeMaintenance({
      activity: createActivity(10, [2], [10]),
      fileChurn: createFileChurn([20]),
      analyzedFileCommits: 5
    });

    expect(result.confidence).toBe("low");
  });

  it("returns medium confidence with moderate data", () => {
    const result = analyzeMaintenance({
      activity: createActivity(100, [10, 10, 10], [50, 50]),
      fileChurn: createFileChurn([100, 100, 100]),
      analyzedFileCommits: 20
    });

    expect(result.confidence).toBe("medium");
  });

  it("returns high confidence with sufficient data", () => {
    const result = analyzeMaintenance({
      activity: createActivity(
        200,
        [20, 20, 20, 20, 20],
        [100, 100]
      ),
      fileChurn: createFileChurn([100, 100, 100, 100]),
      analyzedFileCommits: 40
    });

    expect(result.confidence).toBe("high");
  });

  it("includes methodological limitations", () => {
    const result = analyzeMaintenance({
      activity: createActivity(100, [10, 10], [100]),
      fileChurn: createFileChurn([100, 50]),
      analyzedFileCommits: 20
    });

    expect(result.limitations.length).toBeGreaterThan(0);
  });

  it("returns zero when no activity or file changes exist", () => {
    const result = analyzeMaintenance({
      activity: createActivity(0, [], []),
      fileChurn: [],
      analyzedFileCommits: 0
    });

    expect(result.score).toBe(0);
    expect(result.confidence).toBe("low");
  });
});