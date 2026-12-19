
import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    repository: {
      findUnique: vi.fn()
    },
    analysis: {
      findMany: vi.fn(),
      count: vi.fn()
    }
  }
}));

vi.mock("../src/config/database.js", () => ({
  prisma: prismaMock
}));

import { getRepositoryAnalysisHistory } from "../src/services/analysis-history.service.js";

describe("getRepositoryAnalysisHistory", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns null when the repository does not exist", async () => {
    prismaMock.repository.findUnique.mockResolvedValue(null);

    const result = await getRepositoryAnalysisHistory(
      "octocat",
      "Hello-World"
    );

    expect(result).toBeNull();

    expect(prismaMock.repository.findUnique).toHaveBeenCalledWith({
      where: {
        fullName: "octocat/Hello-World"
      },
      select: {
        id: true,
        name: true,
        fullName: true,
        htmlUrl: true
      }
    });

    expect(prismaMock.analysis.findMany).not.toHaveBeenCalled();
    expect(prismaMock.analysis.count).not.toHaveBeenCalled();
  });

  it("returns an empty history when the repository has no analyses", async () => {
    prismaMock.repository.findUnique.mockResolvedValue({
      id: "repository-1",
      name: "Hello-World",
      fullName: "octocat/Hello-World",
      htmlUrl: "https://github.com/octocat/Hello-World"
    });

    prismaMock.analysis.findMany.mockResolvedValue([]);
    prismaMock.analysis.count.mockResolvedValue(0);

    const result = await getRepositoryAnalysisHistory(
      "octocat",
      "Hello-World"
    );

    expect(result).not.toBeNull();
    expect(result?.totalAnalyses).toBe(0);
    expect(result?.analyses).toEqual([]);
  });

  it("returns the repository analysis history with the requested limit", async () => {
    const repository = {
      id: "repository-1",
      name: "Hello-World",
      fullName: "octocat/Hello-World",
      htmlUrl: "https://github.com/octocat/Hello-World"
    };

    const analyses = [
      {
        id: "analysis-1",
        status: "COMPLETED",
        confidence: "LOW",
        analyzedCommits: 3,
        analyzedFileCommits: 3,
        totalCommits: 3,
        maintenanceScore: 18.7,
        startedAt: new Date("2026-12-19T10:00:00.000Z"),
        completedAt: new Date("2026-12-19T10:01:00.000Z"),
        createdAt: new Date("2026-12-19T10:01:00.000Z")
      }
    ];

    prismaMock.repository.findUnique.mockResolvedValue(repository);
    prismaMock.analysis.findMany.mockResolvedValue(analyses);
    prismaMock.analysis.count.mockResolvedValue(5);

    const result = await getRepositoryAnalysisHistory(
      "octocat",
      "Hello-World",
      1
    );

    expect(result).toEqual({
      repository,
      totalAnalyses: 5,
      analyses
    });

    expect(prismaMock.analysis.findMany).toHaveBeenCalledWith({
      where: {
        repositoryId: "repository-1"
      },
      orderBy: {
        createdAt: "desc"
      },
      take: 1,
      select: {
        id: true,
        status: true,
        confidence: true,
        analyzedCommits: true,
        analyzedFileCommits: true,
        totalCommits: true,
        maintenanceScore: true,
        startedAt: true,
        completedAt: true,
        createdAt: true
      }
    });

    expect(prismaMock.analysis.count).toHaveBeenCalledWith({
      where: {
        repositoryId: "repository-1"
      }
    });
  });
});