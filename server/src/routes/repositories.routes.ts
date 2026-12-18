
import { Router } from "express";
import { z } from "zod";
import {
  getGitHubRepository,
  getGitHubCommits,
  getGitHubCommitFiles,
  getGitHubRateLimit,
  GitHubRepositoryUrlError
} from "../services/github.service.js";
import { analyzeActivity } from "../services/analysis/activity.service.js";
import { analyzeFileChurn } from "../services/analysis/file-churn.service.js";
import { analyzeMaintenance } from "../services/analysis/maintenance.service.js";

export const repositoriesRouter = Router();

const repositorySchema = z.object({
  url: z.string().url()
}).strict();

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

    const status =
      typeof error === "object" && error !== null && "status" in error
        ? Number(error.status)
        : undefined;

    if (status === 404) {
      return res.status(404).json({
        error: "GitHub repository not found."
      });
    }

    if (status === 403 || status === 429) {
      return res.status(503).json({
        error: "GitHub API rate limit reached. Try again later."
      });
    }

    console.error("GitHub repository lookup failed:", error);

    return res.status(502).json({
      error: "Unable to retrieve repository data from GitHub."
    });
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
    const status =
      typeof error === "object" && error !== null && "status" in error
        ? Number(error.status)
        : undefined;

    if (status === 404) {
      return res.status(404).json({
        error: "Repository not found."
      });
    }

    if (status === 403 || status === 429) {
      return res.status(503).json({
        error: "GitHub API rate limit reached. Try again later."
      });
    }

    console.error("GitHub commits lookup failed:", error);

    return res.status(502).json({
      error: "Unable to retrieve commits from GitHub."
    });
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
    const status =
      typeof error === "object" && error !== null && "status" in error
        ? Number(error.status)
        : undefined;

    if (status === 404) {
      return res.status(404).json({
        error: "Repository not found."
      });
    }

    if (status === 403 || status === 429) {
      return res.status(503).json({
        error: "GitHub API rate limit reached. Try again later."
      });
    }

    console.error("Repository analysis failed:", error);

    return res.status(502).json({
      error: "Unable to analyze repository."
    });
  }
});

repositoriesRouter.get("/rate-limit", async (_req, res) => {
  try {
    const rateLimit = await getGitHubRateLimit();
    return res.status(200).json(rateLimit);
  } catch (error) {
    console.error("GitHub rate limit lookup failed:", error);

    return res.status(502).json({
      error: "Unable to retrieve GitHub rate limit."
    });
  }
});