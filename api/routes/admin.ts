import { Router, type Request, type Response } from "express";
import {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  getOrgs,
} from "../data/db.js";
import { authMiddleware, requireRoles } from "../middleware/auth.js";
import { ApiError } from "../middleware/errorHandler.js";
import type { User } from "../../src/types/model.types";

const router = Router();

router.use(authMiddleware(true));
router.use(requireRoles(["state_admin", "province_admin"]));

router.get("/users", (req: Request, res: Response): void => {
  const users = getUsers();
  const orgs = getOrgs();
  const orgMap = new Map(orgs.map((o) => [o.id, o.name]));

  const usersWithOrgName = users.map((u) => ({
    ...u,
    orgName: orgMap.get(u.orgId) || "",
  }));

  res.json({
    code: 0,
    data: usersWithOrgName,
    message: "ok",
  });
});

router.post("/users", (req: Request, res: Response): void => {
  const { username, password, realName, role, orgId, phone } = req.body;

  if (!username || !password || !realName || !role || !orgId || !phone) {
    res.status(400).json({
      code: 1,
      message: "请填写完整的用户信息",
    });
    return;
  }

  const existingUser = getUserById(username);
  if (existingUser) {
    res.status(400).json({
      code: 1,
      message: "用户名已存在",
    });
    return;
  }

  const newUser = createUser({
    username,
    password,
    realName,
    role,
    orgId,
    phone,
  } as Omit<User, "id">);

  res.status(201).json({
    code: 0,
    data: {
      id: newUser.id,
      username: newUser.username,
      realName: newUser.realName,
      role: newUser.role,
      orgId: newUser.orgId,
      phone: newUser.phone,
    },
    message: "用户创建成功",
  });
});

router.put("/users/:id", (req: Request, res: Response, next): void => {
  const { id } = req.params;
  const userData = req.body;

  const updatedUser = updateUser(id, userData);

  if (!updatedUser) {
    return next(new ApiError("用户不存在", 404, 404));
  }

  const { password, ...safeUser } = updatedUser;

  res.json({
    code: 0,
    data: safeUser,
    message: "用户更新成功",
  });
});

router.delete("/users/:id", (req: Request, res: Response, next): void => {
  const { id } = req.params;

  const success = deleteUser(id);

  if (!success) {
    return next(new ApiError("用户不存在", 404, 404));
  }

  res.json({
    code: 0,
    data: null,
    message: "用户删除成功",
  });
});

export default router;
