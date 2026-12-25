import express from "express";
import cors from "cors";
import analyzerRoutes from "./modules/analyzer/analyzer.routes.js";
import apiFlowRoutes from "./modules/api-flow/routes/api-flow.routes.js";
import changeImpactRoutes from "./modules/change-impact/routes/changeImpact.routes.js";
const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: "10mb" }));
// Root route
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "RepoMind AI backend is running!",
  });
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Server is healthy",
  });
});

// Analyzer routes
app.use("/api/analyzer", analyzerRoutes);
app.use("/api/api-flow", apiFlowRoutes)
app.use("/api/change-impact", changeImpactRoutes);
export default app;
