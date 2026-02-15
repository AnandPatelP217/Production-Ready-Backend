// src/routes/user.route.js
import { Router } from "express";
import {
  register,
  login,
  refreshToken,
  logout,
  createUser,
} from "../controllers/user.controller.js";
import { authMiddleware } from "../middlewares/user.middleware.js";
import { authorise } from "../middlewares/role.middleware.js";

const router = Router();

// ─── Public routes ────────────────────────────────────────────
router.post("/register", register);
router.post("/login", login);
router.post("/refresh-token", refreshToken); // reads refresh token from HttpOnly cookie

// ─── Protected routes (must be logged in) ─────────────────────
router.post("/logout", authMiddleware, logout);

// ─── Admin-only routes ────────────────────────────────────────
router.post("/create", authMiddleware, authorise("admin"), createUser);

export default router;
