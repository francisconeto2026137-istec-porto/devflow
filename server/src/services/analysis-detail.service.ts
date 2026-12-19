
import { prisma } from "../config/database.js";

export async function getAnalysisDetails(id: string) {
  return prisma.analysis.findUnique({
    where: {
      id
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
}