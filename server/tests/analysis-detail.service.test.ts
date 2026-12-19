
import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    analysis: {
      findUnique: vi.fn()
    }
  }
}));

vi.mock("../src/config/database.js", () => ({
  prisma: prismaMock
}));

import { getAnalysisDetails } from "../src/services/analysis-detail.service.js";

describe("getAnalysisDetails", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns null when the analysis does not exist", async () => {
    prismaMock.analysis.findUnique.mockResolvedValue(null);

    const result = await getAnalysisDetails("invalid-id");

    expect(result).toBeNull();

    expect(prismaMock.analysis.findUnique).toHaveBeenCalledWith({
      where: {
        id: "invalid-id"
      },
      include: {
        repository: {
          select: {
            id: true,
            name: true,
            fullName: true,
            htmlUrl: true,
            description: true,
            language: true,
            ownerLogin: true,
            ownerAvatarUrl: true
          }
        },
        dailyActivity: true,
        weeklyActivity: true,
        contributors: true,
        fileChurn: true,
        limitations: true
      }
    });
  });

  it("returns the complete analysis with all related data", async () => {
    const analysis = {
      id: "analysis-1",
      status: "COMPLETED",
      maintenanceScore: 18.7,
      repository: {
        id: "repository-1",
        fullName: "octocat/Hello-World"
      },
      dailyActivity: [{ commits: 3 }],
      weeklyActivity: [{ commits: 3 }],
      contributors: [{ author: "octocat", commits: 3 }],
      fileChurn: [{ filename: "README.md", changes: 2 }],
      limitations: [{ message: "Limited commit history" }]
    };

    prismaMock.analysis.findUnique.mockResolvedValue(analysis);

    const result = await getAnalysisDetails("analysis-1");

    expect(result).toEqual(analysis);

    expect(result?.repository.fullName).toBe("octocat/Hello-World");
    expect(result?.status).toBe("COMPLETED");
    expect(result?.maintenanceScore).toBe(18.7);

    expect(result?.dailyActivity).toHaveLength(1);
    expect(result?.weeklyActivity).toHaveLength(1);
    expect(result?.contributors).toHaveLength(1);
    expect(result?.fileChurn).toHaveLength(1);
    expect(result?.limitations).toHaveLength(1);
  });
});