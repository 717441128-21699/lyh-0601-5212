import { Router, type Request, type Response } from "express";
import { verifyUser, getUserOrgName } from "../data/db.js";
import type { AuthenticatedUser } from "../middleware/auth.js";
import { generateToken } from "../middleware/auth.js";

const router = Router();

router.post("/login", (req: Request, res: Response): void => {
  const { username, password } = req.body;

  if (!username || !password) {
    res.status(400).json({
      code: 1,
      message: "用户名和密码不能为空",
    });
    return;
  }

  const user = verifyUser(username, password);

  if (!user) {
    res.status(401).json({
      code: 1,
      message: "用户名或密码错误",
    });
    return;
  }

  const orgName = getUserOrgName(user.orgId);

  const authUser: AuthenticatedUser = {
    id: user.id,
    username: user.username,
    realName: user.realName,
    role: user.role,
    orgId: user.orgId,
    orgName,
  };

  const token = generateToken(authUser);

  res.json({
    code: 0,
    data: {
      token,
      user: authUser,
    },
    message: "ok",
  });
});

router.post("/logout", (req: Request, res: Response): void => {
  res.json({
    code: 0,
    data: null,
    message: "登出成功",
  });
});

export default router;
