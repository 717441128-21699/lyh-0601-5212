import { Router, type Request, type Response } from "express";
import {
  getAlerts,
  getAlertById,
  getApprovalStepsByAlertId,
  updateAlertStatus,
  executeAlert,
} from "../data/db.js";
import { authMiddleware } from "../middleware/auth.js";
import { ApiError } from "../middleware/errorHandler.js";
import type { AlertStatus } from "../../src/types/model.types";

const router = Router();

router.get("/", authMiddleware(false), (req: Request, res: Response): void => {
  const {
    page,
    pageSize,
    status,
    level,
    type,
    province,
    lineId,
  } = req.query;

  const options = {
    page: page ? parseInt(page as string, 10) : undefined,
    pageSize: pageSize ? parseInt(pageSize as string, 10) : undefined,
    status: status as AlertStatus | undefined,
    level: typeof level === "string" ? level : undefined,
    type: typeof type === "string" ? type : undefined,
    province: typeof province === "string" ? province : undefined,
    lineId: typeof lineId === "string" ? lineId : undefined,
  };

  const result = getAlerts(options);
  res.json({
    code: 0,
    data: {
      list: result.data,
      total: result.total,
      page: result.page,
      pageSize: result.pageSize,
    },
    message: "ok",
  });
});

router.get("/:id", authMiddleware(false), (req: Request, res: Response, next): void => {
  const { id } = req.params;
  const alert = getAlertById(id);

  if (!alert) {
    return next(new ApiError("告警不存在", 404, 404));
  }

  const approvalSteps = getApprovalStepsByAlertId(id);

  res.json({
    code: 0,
    data: {
      ...alert,
      approvalSteps,
    },
    message: "ok",
  });
});

router.post("/:id/acknowledge", authMiddleware(true), (req: Request, res: Response, next): void => {
  const { id } = req.params;
  const { comment } = req.body;
  const user = req.user;

  if (!user) {
    return next(new ApiError("需要登录认证", 401, 401));
  }

  const { alert, steps } = updateAlertStatus(
    id,
    1,
    user.role,
    user.realName,
    comment
  );

  if (!alert) {
    return next(new ApiError("告警不存在", 404, 404));
  }

  res.json({
    code: 0,
    data: {
      alert,
      approvalSteps: steps,
    },
    message: "现场确认成功",
  });
});

router.post("/:id/review", authMiddleware(true), (req: Request, res: Response, next): void => {
  const { id } = req.params;
  const { comment } = req.body;
  const user = req.user;

  if (!user) {
    return next(new ApiError("需要登录认证", 401, 401));
  }

  const { alert, steps } = updateAlertStatus(
    id,
    2,
    user.role,
    user.realName,
    comment
  );

  if (!alert) {
    return next(new ApiError("告警不存在", 404, 404));
  }

  res.json({
    code: 0,
    data: {
      alert,
      approvalSteps: steps,
    },
    message: "复核成功",
  });
});

router.post("/:id/approve", authMiddleware(true), (req: Request, res: Response, next): void => {
  const { id } = req.params;
  const { comment } = req.body;
  const user = req.user;

  if (!user) {
    return next(new ApiError("需要登录认证", 401, 401));
  }

  const { alert, steps } = updateAlertStatus(
    id,
    3,
    user.role,
    user.realName,
    comment
  );

  if (!alert) {
    return next(new ApiError("告警不存在", 404, 404));
  }

  res.json({
    code: 0,
    data: {
      alert,
      approvalSteps: steps,
    },
    message: "批准成功",
  });
});

router.post("/:id/execute", authMiddleware(true), (req: Request, res: Response, next): void => {
  const { id } = req.params;
  const { executionType = "其他" } = req.body;
  const user = req.user;

  if (!user) {
    return next(new ApiError("需要登录认证", 401, 401));
  }

  const validTypes = ["融冰", "降压", "其他"];
  const type = validTypes.includes(executionType)
    ? (executionType as "融冰" | "降压" | "其他")
    : "其他";

  const { alert, success } = executeAlert(id, type);

  if (!success || !alert) {
    return next(new ApiError("告警不存在", 404, 404));
  }

  res.json({
    code: 0,
    data: alert,
    message: "执行成功",
  });
});

export default router;
