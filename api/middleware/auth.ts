import type { Request, Response, NextFunction } from "express";
import type { UserRole } from "../../src/types/model.types";

export interface AuthenticatedUser {
  id: string;
  username: string;
  realName: string;
  role: UserRole;
  orgId: string;
  orgName: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

const JWT_SECRET = "powergrid-monitor-secret-key";

export const generateToken = (user: AuthenticatedUser): string => {
  const payload = Buffer.from(
    JSON.stringify({
      ...user,
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24,
    })
  ).toString("base64");
  const signature = Buffer.from(
    `${payload}.${JWT_SECRET}`
  ).toString("base64").slice(0, 16);
  return `${payload}.${signature}`;
};

export const parseToken = (token: string): AuthenticatedUser | null => {
  try {
    const [payloadStr, signature] = token.split(".");
    const expectedSignature = Buffer.from(
      `${payloadStr}.${JWT_SECRET}`
    ).toString("base64").slice(0, 16);

    if (signature !== expectedSignature) {
      return null;
    }

    const payload = JSON.parse(Buffer.from(payloadStr, "base64").toString());

    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }

    const { id, username, realName, role, orgId, orgName } = payload;
    return { id, username, realName, role, orgId, orgName };
  } catch {
    return null;
  }
};

export const authMiddleware = (
  required: boolean = true
) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      if (!required) {
        return next();
      }
      res.status(401).json({
        code: 401,
        message: "未提供认证令牌",
      });
      return;
    }

    const token = authHeader.slice(7);
    const user = parseToken(token);

    if (!user) {
      if (!required) {
        return next();
      }
      res.status(401).json({
        code: 401,
        message: "令牌无效或已过期",
      });
      return;
    }

    req.user = user;
    next();
  };
};

export const requireRoles = (roles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        code: 401,
        message: "需要登录认证",
      });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        code: 403,
        message: "权限不足",
      });
      return;
    }

    next();
  };
};

export default authMiddleware;
