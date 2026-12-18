
import { describe, expect, it } from "vitest";
import {
  analyzeFileChurn,
  type ChangedFileRecord
} from "../src/services/analysis/file-churn.service.js";

describe("analyzeFileChurn", () => {
  it("aggregates changes for the same file", () => {
    const commits: ChangedFileRecord[][] = [
      [
        {
          filename: "src/App.tsx",
          status: "modified",
          additions: 10,
          deletions: 5,
          changes: 15
        }
      ],
      [
        {
          filename: "src/App.tsx",
          status: "modified",
          additions: 3,
          deletions: 2,
          changes: 5
        }
      ]
    ];

    expect(analyzeFileChurn(commits)).toEqual([
      {
        filename: "src/App.tsx",
        changes: 20,
        additions: 13,
        deletions: 7,
        commits: 2
      }
    ]);
  });

  it("counts a file only once per commit", () => {
    const commits: ChangedFileRecord[][] = [
      [
        {
          filename: "src/App.tsx",
          status: "modified",
          additions: 2,
          deletions: 1,
          changes: 3
        },
        {
          filename: "src/App.tsx",
          status: "modified",
          additions: 4,
          deletions: 2,
          changes: 6
        }
      ]
    ];

    const result = analyzeFileChurn(commits);

    expect(result[0].commits).toBe(1);
    expect(result[0].changes).toBe(9);
  });

  it("sorts files by total changes", () => {
    const commits: ChangedFileRecord[][] = [
      [
        {
          filename: "src/App.tsx",
          status: "modified",
          additions: 2,
          deletions: 1,
          changes: 3
        },
        {
          filename: "src/api.ts",
          status: "modified",
          additions: 10,
          deletions: 5,
          changes: 15
        }
      ]
    ];

    const result = analyzeFileChurn(commits);

    expect(result.map((file) => file.filename)).toEqual([
      "src/api.ts",
      "src/App.tsx"
    ]);
  });

  it("returns an empty array when there are no files", () => {
    expect(analyzeFileChurn([])).toEqual([]);
  });
});