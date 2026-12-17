
import { Router } from "express";
import { z } from "zod";
import {
  getGitHubRepository,
  GitHubRepositoryUrlError
} from "../services/github.service.js";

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