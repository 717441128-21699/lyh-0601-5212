import { Router, type Request, type Response } from "express";
import {
  getRiskForecast,
  getOptimalRoutes,
  getDronePlans,
} from "../data/db.js";
import { authMiddleware } from "../middleware/auth.js";

const router = Router();

router.post("/upload-plan", authMiddleware(true), (req: Request, res: Response): void => {
  const { file, base64, fileName } = req.body;

  if (!base64 && !file) {
    res.status(400).json({
      code: 1,
      message: "请上传巡检计划文件",
    });
    return;
  }

  const planId = `plan-${Date.now()}`;
  const parsedWaypoints = [
    { lng: 118.78, lat: 32.07 },
    { lng: 119.1, lat: 33.0 },
    { lng: 119.4, lat: 34.2 },
  ];

  res.json({
    code: 0,
    data: {
      planId,
      fileName: fileName || "inspection_plan.kml",
      parsedSuccess: true,
      waypoints: parsedWaypoints,
      towerCount: parsedWaypoints.length * 15,
      estimatedDistanceKm: 320,
      message: "巡检计划文件解析成功",
    },
    message: "ok",
  });
});

router.get("/risk-forecast", authMiddleware(false), (req: Request, res: Response): void => {
  const forecast = getRiskForecast();
  res.json({
    code: 0,
    data: forecast,
    message: "ok",
  });
});

router.get("/optimal-route", authMiddleware(false), (req: Request, res: Response): void => {
  const routes = getOptimalRoutes();
  res.json({
    code: 0,
    data: routes,
    message: "ok",
  });
});

router.get("/drone-plan", authMiddleware(false), (req: Request, res: Response): void => {
  const plans = getDronePlans();
  res.json({
    code: 0,
    data: plans,
    message: "ok",
  });
});

export default router;
