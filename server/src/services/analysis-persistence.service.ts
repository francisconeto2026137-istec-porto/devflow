
import { prisma } from "../config/database.js";

import type { ActivityAnalysis } from "./analysis/activity.service.js";
import type { FileChurn } from "./analysis/file-churn.service.js";
import type { MaintenanceAnalysis } from "./analysis/maintenance.service.js";

interface SaveAnalysisInput {
  repositoryId: string;
  analyzedCommits: number;
  analyzedFileCommits: number;
  activity: ActivityAnalysis;
  fileChurn: FileChurn[];
  maintenance: MaintenanceAnalysis;
}

const confidenceMap = {
  low: "LOW",
  medium: "MEDIUM",
  high: "HIGH"
} as const;

export async function saveAnalysis(input: SaveAnalysisInput) {
  const {
    repositoryId,
    analyzedCommits,
    analyzedFileCommits,
    activity,
    fileChurn,
    maintenance
  } = input;

  const activityDimension = maintenance.dimensions.activity;
  const contributorDimension = maintenance.dimensions.contributors;
  const fileChurnDimension = maintenance.dimensions.fileChurn;

  return prisma.analysis.create({
    data: {
      repositoryId,
      status: "COMPLETED",
      confidence: confidenceMap[maintenance.confidence],

      startedAt: new Date(),
      completedAt: new Date(),

      analyzedCommits,
      analyzedFileCommits,

      totalCommits: activity.totalCommits,
      activeDays: activity.activeDays,
      averageCommitsPerDay: activity.averageCommitsPerDay,
      observedWeeks: activity.observedWeeks,

      maintenanceScore: maintenance.score,

      activityScore: activityDimension.score,
      activityWeight: activityDimension.weight,
      activityWeightedScore: activityDimension.weightedScore,
      activityDescription: activityDimension.description,

      contributorScore: contributorDimension.score,
      contributorWeight: contributorDimension.weight,
      contributorWeightedScore: contributorDimension.weightedScore,
      contributorDescription: contributorDimension.description,

      fileChurnScore: fileChurnDimension.score,
      fileChurnWeight: fileChurnDimension.weight,
      fileChurnWeightedScore: fileChurnDimension.weightedScore,
      fileChurnDescription: fileChurnDimension.description,

      dailyActivity: {
        create: activity.dailyActivity.map((item) => ({
          date: new Date(`${item.date}T00:00:00.000Z`),
          commits: item.commits
        }))
      },

      weeklyActivity: {
        create: activity.weeklyActivity.map((item) => ({
          week: new Date(`${item.week}T00:00:00.000Z`),
          commits: item.commits
        }))
      },

      contributors: {
        create: activity.contributors.map((item) => ({
          author: item.author,
          commits: item.commits
        }))
      },

      fileChurn: {
        create: fileChurn.map((item) => ({
          filename: item.filename,
          changes: item.changes,
          additions: item.additions,
          deletions: item.deletions,
          commits: item.commits
        }))
      },

      limitations: {
        create: maintenance.limitations.map((message, position) => ({
          message,
          position
        }))
      }
    },
    include: {
      dailyActivity: true,
      weeklyActivity: true,
      contributors: true,
      fileChurn: true,
      limitations: true
    }
  });
}