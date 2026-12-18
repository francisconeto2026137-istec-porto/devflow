
import { describe, it, expect } from "vitest";
import { analyzeActivity } from "../src/services/analysis/activity.service.js";

describe("analyzeActivity", () => {
  it("counts commits and active days", () => {
    const commits = [
      {
        sha: "1",
        message: "First commit",
        author: "Francisco",
        date: "2026-12-14T10:00:00Z",
        url: "https://github.com/example/commit/1"
      },
      {
        sha: "2",
        message: "Second commit",
        author: "Francisco",
        date: "2026-12-14T15:00:00Z",
        url: "https://github.com/example/commit/2"
      },
      {
        sha: "3",
        message: "Third commit",
        author: "Maria",
        date: "2026-12-15T10:00:00Z",
        url: "https://github.com/example/commit/3"
      }
    ];

    const result = analyzeActivity(commits);

    expect(result.totalCommits).toBe(3);
    expect(result.activeDays).toBe(2);
    expect(result.averageCommitsPerDay).toBe(1.5);
  });

  it("groups commits by day", () => {
    const commits = [
      {
        sha: "1",
        message: "First",
        author: "Francisco",
        date: "2026-12-14T10:00:00Z",
        url: "url"
      },
      {
        sha: "2",
        message: "Second",
        author: "Francisco",
        date: "2026-12-14T15:00:00Z",
        url: "url"
      }
    ];

    const result = analyzeActivity(commits);

    expect(result.dailyActivity).toEqual([
      { date: "2026-12-14", commits: 2 }
    ]);
  });

  it("groups weeks starting on Monday", () => {
    const commits = [
      {
        sha: "1",
        message: "Sunday",
        author: "Francisco",
        date: "2026-12-13T10:00:00Z",
        url: "url"
      },
      {
        sha: "2",
        message: "Monday",
        author: "Maria",
        date: "2026-12-14T10:00:00Z",
        url: "url"
      }
    ];

    const result = analyzeActivity(commits);

    expect(result.weeklyActivity).toEqual([
      { week: "2026-12-07", commits: 1 },
      { week: "2026-12-14", commits: 1 }
    ]);
  });

  it("ignores commits with invalid dates", () => {
    const commits = [
      {
        sha: "1",
        message: "Valid",
        author: "Francisco",
        date: "2026-12-14T10:00:00Z",
        url: "url"
      },
      {
        sha: "2",
        message: "Invalid",
        author: "Maria",
        date: "invalid-date",
        url: "url"
      },
      {
        sha: "3",
        message: "Missing date",
        author: "Unknown",
        date: null,
        url: "url"
      }
    ];

    const result = analyzeActivity(commits);

    expect(result.totalCommits).toBe(1);
    expect(result.activeDays).toBe(1);
  });

  it("returns empty metrics when there are no valid commits", () => {
    const result = analyzeActivity([]);

    expect(result.totalCommits).toBe(0);
    expect(result.activeDays).toBe(0);
    expect(result.averageCommitsPerDay).toBe(0);
    expect(result.dailyActivity).toEqual([]);
    expect(result.weeklyActivity).toEqual([]);
    expect(result.contributors).toEqual([]);
  });
});