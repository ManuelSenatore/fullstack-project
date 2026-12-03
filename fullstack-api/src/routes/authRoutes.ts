import { Router, type Router as RouterType } from "express";
// Registra POST /register con middleware e controller
import { validateRegisterBody } from "../middlewares/validateRegisterBody.js";
import {
  loginController,
  meController,
  registerController,
  refreshController,
  logoutController,
} from "../controllers/authController.js";
import { validateLoginBody } from "../middlewares/validateLoginBody.js";
import { authenticateToken } from "../middlewares/authenticateToken.js";

const router: RouterType = Router();

router.post("/register", validateRegisterBody, registerController);
router.post("/login", validateLoginBody, loginController);
router.get("/me", authenticateToken, meController);
router.post("/refresh", refreshController);
router.post("/logout", logoutController);
export default router;
