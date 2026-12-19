
import { Router } from "express";
import { getAnalysisDetails } from "../services/analysis-detail.service.js";

export const analysesRouter = Router();

analysesRouter.get("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const analysis = await getAnalysisDetails(id);

    if (!analysis) {
      return res.status(404).json({
        error: "Analysis not found."
      });
    }

    return res.status(200).json(analysis);
  } catch (error) {
    console.error("Analysis details lookup failed.", error);

    return res.status(500).json({
      error: "Unable to retrieve analysis details. Please try again later."
    });
  }
});