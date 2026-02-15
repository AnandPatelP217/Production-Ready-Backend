// src/controllers/user.controller.js
import { userService } from "../services/user.service.js";
import { AUTH } from "../constants/auth.js";
import { STATUS } from "../constants/statusCodes.js";
import { sendResponse } from "../utils/sendResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// ─── Helper: attach refresh token as HttpOnly cookie ──────────
const setRefreshCookie = (res, refreshToken) => {
  res.cookie(AUTH.REFRESH_COOKIE_NAME, refreshToken, AUTH.REFRESH_COOKIE_OPTIONS);
};

const clearRefreshCookie = (res) => {
  res.clearCookie(AUTH.REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: AUTH.REFRESH_COOKIE_OPTIONS.secure,
    sameSite: AUTH.REFRESH_COOKIE_OPTIONS.sameSite,
    path: AUTH.REFRESH_COOKIE_OPTIONS.path,
  });
};

// ─── REGISTER ─────────────────────────────────────────────────
export const register = asyncHandler(async (req, res) => {
  const { accessToken, refreshToken, user } = await userService.register(req.body);

  setRefreshCookie(res, refreshToken);

  sendResponse(res, STATUS.CREATED, "Registration successful", {
    accessToken,
    user,
  });
});

// ─── LOGIN ────────────────────────────────────────────────────
export const login = asyncHandler(async (req, res) => {
  const { accessToken, refreshToken, user } = await userService.login(req.body);

  setRefreshCookie(res, refreshToken);

  sendResponse(res, STATUS.OK, "Login successful", {
    accessToken,
    user,
  });
});

// ─── REFRESH TOKEN ────────────────────────────────────────────
export const refreshToken = asyncHandler(async (req, res) => {
  const oldRefreshToken = req.cookies?.[AUTH.REFRESH_COOKIE_NAME];

  const { accessToken, refreshToken: newRefreshToken } =
    await userService.refreshToken(oldRefreshToken);

  setRefreshCookie(res, newRefreshToken);

  sendResponse(res, STATUS.OK, "Token refreshed", {
    accessToken,
  });
});

// ─── LOGOUT ───────────────────────────────────────────────────
export const logout = asyncHandler(async (req, res) => {
  await userService.logout(req.user.userId);

  clearRefreshCookie(res);

  sendResponse(res, STATUS.OK, "Logged out successfully");
});

// ─── CREATE USER (admin only) ─────────────────────────────────
export const createUser = asyncHandler(async (req, res) => {
  const user = await userService.createUser(req.body);

  sendResponse(res, STATUS.CREATED, "User created", { user });
});
