import { Router, type Request, type Response } from "express";
import {
  getDashboardSummary,
  getProvinceHealth,
  getTopRisks,
  getRecentAlerts,
} from "../data/db.js";
import { authMiddleware } from "../middleware/auth.js";

const router = Router();

router.get("/summary", authMiddleware(false), (req: Request, res: Response): void => {
  const summary = getDashboardSummary();
  res.json({
    code: 0,
    data: summary,
    message: "ok",
  });
});

router.get("/heatmap", authMiddleware(false), (req: Request, res: Response): void => {
  const heatmap = getProvinceHealth();
  res.json({
    code: 0,
    data: heatmap,
    message: "ok",
  });
});

router.get("/top-risks", authMiddleware(false), (req: Request, res: Response): void => {
  const topRisks = getTopRisks();
  res.json({
    code: 0,
    data: topRisks,
    message: "ok",
  });
});

router.get("/recent-alerts", authMiddleware(false), (req: Request, res: Response): void => {
  const recentAlerts = getRecentAlerts();
  res.json({
    code: 0,
    data: recentAlerts,
    message: "ok",
  });
});

export default router;
