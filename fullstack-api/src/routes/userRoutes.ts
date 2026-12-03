import { Router, type Router as RouterType } from "express";

import {
  getUsers,
  getUser,
  updateUserController,
  deleteUserController,
} from "../controllers/userController.js";

import { validateUserId } from "../middlewares/validateUserId.js";
import { validateUserBody } from "../middlewares/validateUserBody.js";
import { authenticateToken } from "../middlewares/authenticateToken.js";
import { authorizeUser } from "../middlewares/authorizeUser.js";
const router: RouterType = Router();

router.get("/", authenticateToken, getUsers);

router.get("/:id", authenticateToken, validateUserId, getUser);

router.put(
  "/:id",
  authenticateToken,
  validateUserId,
  authorizeUser,
  validateUserBody,
  updateUserController,
);

router.delete(
  "/:id",
  authenticateToken,
  validateUserId,
  authorizeUser,
  deleteUserController,
);

export default router;
