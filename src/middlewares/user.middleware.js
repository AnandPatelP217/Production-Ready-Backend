// src/middlewares/user.middleware.js
import jwt from "jsonwebtoken";
import AppError from "../utils/AppError.js";
import { STATUS } from "../constants/statusCodes.js";

/**
 * Authentication middleware.
 * Reads the access token from:
 *   1. Authorization: Bearer <token>  header
 *   2. (fallback) access token cookie — useful for SSR
 *
 * On success, sets req.user = { userId, role }
 */
export const authMiddleware = (req, _res, next) => {
  // 1. Try Authorization header first
  let token = req.headers.authorization?.startsWith("Bearer")
    ? req.headers.authorization.split(" ")[1]
    : null;

  // 2. Fallback: cookie (if you decide to also send access token in a cookie)
  if (!token && req.cookies?.accessToken) {
    token = req.cookies.accessToken;
  }

  if (!token) {
    return next(
      new AppError("You are not logged in. Please log in to get access.", STATUS.UNAUTHORIZED)
    );
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { userId, role, iat, exp }
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return next(new AppError("Access token expired. Please refresh.", STATUS.UNAUTHORIZED));
    }
    return next(new AppError("Invalid access token.", STATUS.UNAUTHORIZED));
  }
};
