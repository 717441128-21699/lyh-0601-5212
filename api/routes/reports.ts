import { Router, type Request, type Response } from "express";
import {
  getReports,
  getReportById,
  generateReport,
} from "../data/db.js";
import { authMiddleware } from "../middleware/auth.js";
import { ApiError } from "../middleware/errorHandler.js";

const router = Router();

router.get("/", authMiddleware(false), (req: Request, res: Response): void => {
  const reports = getReports();
  res.json({
    code: 0,
    data: reports,
    message: "ok",
  });
});

router.get("/:id", authMiddleware(false), (req: Request, res: Response, next): void => {
  const { id } = req.params;
  const report = getReportById(id);

  if (!report) {
    return next(new ApiError("报告不存在", 404, 404));
  }

  res.json({
    code: 0,
    data: report,
    message: "ok",
  });
});

router.post("/generate", authMiddleware(true), (req: Request, res: Response): void => {
  const newReport = generateReport();
  res.json({
    code: 0,
    data: newReport,
    message: "报告生成成功",
  });
});

export default router;
