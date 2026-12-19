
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

export const repositoriesRouter = Router();

const repositorySchema = z.object({
  url: z.string().url()
}).strict();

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

repositoriesRouter.post("/", async (req, res) => {
  const validation = repositorySchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      error: "Invalid request body.",
      details: validation.error.issues
    });
  }

  try {
    const repository = await getGitHubRepository(validation.data.url);

    return res.status(200).json({ repository });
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

repositoriesRouter.get("/:owner/:repo/analysis", async (req, res) => {
  const { owner, repo } = req.params;

  try {
    const commits = await getGitHubCommits(owner, repo);
    const analysis = analyzeActivity(commits);

    const commitFiles = await getGitHubCommitFiles(
      owner,
      repo,
      commits.map((commit) => commit.sha)
    );

    const fileChurn = analyzeFileChurn(commitFiles);

    const analyzedFileCommits = commitFiles.filter(
      (files) => files.length > 0
    ).length;

    const maintenance = analyzeMaintenance({
      activity: analysis,
      fileChurn,
      analyzedFileCommits
    });

    return res.status(200).json({
      repository: `${owner}/${repo}`,
      analyzedCommits: commits.length,
      analyzedFileCommits,
      analysis,
      fileChurn,
      maintenance
    });
  } catch (error) {
    return handleGitHubError(
      error,
      res,
      "Repository analysis failed"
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