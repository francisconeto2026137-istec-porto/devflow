
import express from "express";
import cors from "cors";

import { env } from "./config/env.js";
import { healthRouter } from "./routes/health.routes.js";
import { repositoriesRouter } from "./routes/repositories.routes.js";
import { analysesRouter } from "./routes/analyses.routes.js";

export const app = express();

app.use(cors({
  origin: env.CLIENT_URL
}));

app.use(express.json());

app.use("/api/health", healthRouter);
app.use("/api/repositories", repositoriesRouter);
app.use("/api/analyses", analysesRouter);