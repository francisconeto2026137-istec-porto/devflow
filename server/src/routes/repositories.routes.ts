
import { Router, type Response } from "express";
import { z } from "zod";

import {
  getGitHubRepository,
  getGitHubCommits,
  getGitHubCommitFiles,
  getGitHubRateLimit,
  GitHubRepositoryUrlError
} from "../services/github.service.js";

import { classifyGitHubApiError } from "../errors/github-api.error.js";

import { analyzeActivity } from "../services/analysis/activity.service.js";
import { analyzeFileChurn } from "../services/analysis/file-churn.service.js";
import { analyzeMaintenance } from "../services/analysis/maintenance.service.js";

import { saveRepository } from "../services/repository-persistence.service.js";
import { saveAnalysis } from "../services/analysis-persistence.service.js";
import { getRepositoryAnalysisHistory } from "../services/analysis-history.service.js";

export const repositoriesRouter = Router();

const repositorySchema = z.object({
  url: z.string().url()
}).strict();

const historyQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

function handleGitHubError(
  error: unknown,
  res: Response,
  context: string
) {
  const apiError = classifyGitHubApiError(error);

  switch (apiError.type) {
    case "NOT_FOUND":
      return res.status(404).json({
        error: apiError.message
      });

    case "UNAUTHORIZED":
      console.error(`${context}: GitHub authentication failed.`, error);

      return res.status(502).json({
        error: "GitHub authentication is not configured correctly."
      });

    case "RATE_LIMIT":
      if (apiError.retryAfterSeconds !== undefined) {
        res.setHeader(
          "Retry-After",
          String(Math.max(0, Math.ceil(apiError.retryAfterSeconds)))
        );
      } else if (apiError.resetAt) {
        const secondsUntilReset = Math.max(
          0,
          Math.ceil((apiError.resetAt.getTime() - Date.now()) / 1000)
        );

        res.setHeader("Retry-After", String(secondsUntilReset));
      }

      return res.status(503).json({
        error: "GitHub API rate limit reached. Try again later.",
        retryAfterSeconds: apiError.retryAfterSeconds,
        resetAt: apiError.resetAt?.toISOString()
      });

    case "FORBIDDEN":
      return res.status(403).json({
        error: "Access to this GitHub resource is forbidden."
      });

    case "TIMEOUT":
      console.error(`${context}: GitHub API request timed out.`, error);

      return res.status(504).json({
        error: "GitHub API request timed out. Try again later."
      });

    case "SERVER_ERROR":
      console.error(`${context}: GitHub server error.`, error);

      return res.status(502).json({
        error: "GitHub is temporarily unavailable."
      });

    case "NETWORK_ERROR":
      console.error(`${context}: GitHub network error.`, error);

      return res.status(502).json({
        error: "Unable to connect to GitHub. Try again later."
      });

    default:
      console.error(`${context}: Unexpected GitHub API error.`, error);

      return res.status(502).json({
        error: "An unexpected error occurred while communicating with GitHub."
      });
  }
}

function handlePersistenceError(
  error: unknown,
  res: Response,
  context: string
) {
  console.error(`${context}: Database operation failed.`, error);

  return res.status(500).json({
    error: "Unable to save repository analysis. Please try again later."
  });
}

repositoriesRouter.post("/", async (req, res) => {
  const validation = repositorySchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      error: "Invalid request body.",
      details: validation.error.issues
    });
  }

  let repository: Awaited<ReturnType<typeof getGitHubRepository>>;

  try {
    repository = await getGitHubRepository(validation.data.url);
  } catch (error) {
    if (error instanceof GitHubRepositoryUrlError) {
      return res.status(400).json({
        error: error.message
      });
    }

    return handleGitHubError(
      error,
      res,
      "GitHub repository lookup failed"
    );
  }

  try {
    const savedRepository = await saveRepository(repository);

    return res.status(200).json({
      repository,
      databaseId: savedRepository.id
    });
  } catch (error) {
    return handlePersistenceError(
      error,
      res,
      "Repository persistence failed"
    );
  }
});

repositoriesRouter.get("/:owner/:repo/commits", async (req, res) => {
  const { owner, repo } = req.params;

  try {
    const commits = await getGitHubCommits(owner, repo);

    return res.status(200).json({
      repository: `${owner}/${repo}`,
      total: commits.length,
      commits
    });
  } catch (error) {
    return handleGitHubError(
      error,
      res,
      "GitHub commits lookup failed"
    );
  }
});

repositoriesRouter.get("/:owner/:repo/history", async (req, res) => {
  const { owner, repo } = req.params;

  const validation = historyQuerySchema.safeParse(req.query);

  if (!validation.success) {
    return res.status(400).json({
      error: "Invalid history query parameters.",
      details: validation.error.issues
    });
  }

  try {
    const history = await getRepositoryAnalysisHistory(
      owner,
      repo,
      validation.data.limit
    );

    if (!history) {
      return res.status(404).json({
        error: "Repository not found in database."
      });
    }

    return res.status(200).json(history);
  } catch (error) {
    return handlePersistenceError(
      error,
      res,
      "Repository analysis history lookup failed"
    );
  }
});

repositoriesRouter.get("/:owner/:repo/analysis", async (req, res) => {
  const { owner, repo } = req.params;

  let repository: Awaited<ReturnType<typeof getGitHubRepository>>;
  let commits: Awaited<ReturnType<typeof getGitHubCommits>>;
  let analysis: ReturnType<typeof analyzeActivity>;
  let fileChurn: ReturnType<typeof analyzeFileChurn>;
  let analyzedFileCommits: number;
  let maintenance: ReturnType<typeof analyzeMaintenance>;

  try {
    repository = await getGitHubRepository(
      `https://github.com/${owner}/${repo}`
    );

    commits = await getGitHubCommits(owner, repo);
    analysis = analyzeActivity(commits);

    const commitFiles = await getGitHubCommitFiles(
      owner,
      repo,
      commits.map((commit) => commit.sha)
    );

    fileChurn = analyzeFileChurn(commitFiles);

    analyzedFileCommits = commitFiles.filter(
      (files) => files.length > 0
    ).length;

    maintenance = analyzeMaintenance({
      activity: analysis,
      fileChurn,
      analyzedFileCommits
    });
  } catch (error) {
    if (error instanceof GitHubRepositoryUrlError) {
      return res.status(400).json({
        error: error.message
      });
    }

    return handleGitHubError(
      error,
      res,
      "Repository analysis failed"
    );
  }

  try {
    const savedRepository = await saveRepository(repository);

    const savedAnalysis = await saveAnalysis({
      repositoryId: savedRepository.id,
      analyzedCommits: commits.length,
      analyzedFileCommits,
      activity: analysis,
      fileChurn,
      maintenance
    });

    return res.status(200).json({
      repository: `${owner}/${repo}`,
      databaseId: savedRepository.id,
      analysisId: savedAnalysis.id,
      analyzedCommits: commits.length,
      analyzedFileCommits,
      analysis,
      fileChurn,
      maintenance
    });
  } catch (error) {
    return handlePersistenceError(
      error,
      res,
      "Analysis persistence failed"
    );
  }
});

repositoriesRouter.get("/rate-limit", async (_req, res) => {
  try {
    const rateLimit = await getGitHubRateLimit();

    return res.status(200).json(rateLimit);
  } catch (error) {
    return handleGitHubError(
      error,
      res,
      "GitHub rate limit lookup failed"
    );
  }
});