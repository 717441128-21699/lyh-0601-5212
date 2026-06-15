import { Router, type Request, type Response } from "express";
import {
  getLines,
  getLineById,
  getTowersByLineId,
  getMonitoringData,
  getTemperatureData,
  getIcingData,
} from "../data/db.js";
import { authMiddleware } from "../middleware/auth.js";
import { ApiError } from "../middleware/errorHandler.js";

const router = Router();

router.get("/", authMiddleware(false), (req: Request, res: Response): void => {
  const { voltageLevel, province } = req.query;

  const filters: { voltageLevel?: string; province?: string } = {};
  if (voltageLevel && typeof voltageLevel === "string") {
    filters.voltageLevel = voltageLevel;
  }
  if (province && typeof province === "string") {
    filters.province = province;
  }

  const lines = getLines(filters);
  res.json({
    code: 0,
    data: lines,
    message: "ok",
  });
});

router.get("/:id", authMiddleware(false), (req: Request, res: Response, next): void => {
  const { id } = req.params;
  const line = getLineById(id);

  if (!line) {
    return next(new ApiError("线路不存在", 404, 404));
  }

  res.json({
    code: 0,
    data: line,
    message: "ok",
  });
});

router.get("/:id/towers", authMiddleware(false), (req: Request, res: Response, next): void => {
  const { id } = req.params;
  const line = getLineById(id);

  if (!line) {
    return next(new ApiError("线路不存在", 404, 404));
  }

  const towers = getTowersByLineId(id);
  res.json({
    code: 0,
    data: towers,
    message: "ok",
  });
});

router.get("/:id/temperature", authMiddleware(false), (req: Request, res: Response, next): void => {
  const { id } = req.params;
  const line = getLineById(id);

  if (!line) {
    return next(new ApiError("线路不存在", 404, 404));
  }

  const data = getTemperatureData(id);
  res.json({
    code: 0,
    data,
    message: "ok",
  });
});

router.get("/:id/icing", authMiddleware(false), (req: Request, res: Response, next): void => {
  const { id } = req.params;
  const line = getLineById(id);

  if (!line) {
    return next(new ApiError("线路不存在", 404, 404));
  }

  const data = getIcingData(id);
  res.json({
    code: 0,
    data,
    message: "ok",
  });
});

router.get("/:id/monitoring", authMiddleware(false), (req: Request, res: Response, next): void => {
  const { id } = req.params;
  const line = getLineById(id);

  if (!line) {
    return next(new ApiError("线路不存在", 404, 404));
  }

  const data = getMonitoringData(id);
  res.json({
    code: 0,
    data,
    message: "ok",
  });
});

export default router;
