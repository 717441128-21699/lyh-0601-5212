import type { Request, Response, NextFunction } from "express";

export class ApiError extends Error {
  public code: number;
  public status: number;

  constructor(message: string, code: number = 1, status: number = 400) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}

export const notFoundHandler = (
  req: Request,
  res: Response
): void => {
  res.status(404).json({
    code: 404,
    message: `接口未找到: ${req.method} ${req.path}`,
  });
};

export const errorHandler = (
  error: Error | ApiError,
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  console.error("[API Error]", {
    path: req.path,
    method: req.method,
    error: error.message,
    stack: error.stack,
  });

  if (error instanceof ApiError) {
    res.status(error.status).json({
      code: error.code,
      message: error.message,
    });
    return;
  }

  if (error.name === "SyntaxError" && error.message.includes("JSON")) {
    res.status(400).json({
      code: 400,
      message: "请求体 JSON 格式错误",
    });
    return;
  }

  res.status(500).json({
    code: 500,
    message: process.env.NODE_ENV === "production"
      ? "服务器内部错误"
      : `服务器错误: ${error.message}`,
  });
};

export default errorHandler;
