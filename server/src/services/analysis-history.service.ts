
import { prisma } from "../config/database.js";

export async function getRepositoryAnalysisHistory(
  owner: string,
  repo: string,
  limit = 20
) {
  const fullName = `${owner}/${repo}`;

  const repository = await prisma.repository.findUnique({
    where: {
      fullName
    },
    select: {
      id: true,
      name: true,
      fullName: true,
      htmlUrl: true
    }
  });

  if (!repository) {
    return null;
  }

  const analyses = await prisma.analysis.findMany({
    where: {
      repositoryId: repository.id
    },
    orderBy: {
      createdAt: "desc"
    },
    take: limit,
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

  return {
    repository,
    totalAnalyses: await prisma.analysis.count({
      where: {
        repositoryId: repository.id
      }
    }),
    analyses
  };
}