// src/middlewares/role.middleware.js
import AppError from "../utils/AppError.js";
import { STATUS } from "../constants/statusCodes.js";

/**
 * Role-based access control middleware.
 * Usage: authorise("admin")  or  authorise("admin", "manager")
 *
 * Must be used AFTER authMiddleware (req.user must exist).
 */
export const authorise = (...allowedRoles) => {
  return (req, _res, next) => {
    if (!req.user) {
      return next(
        new AppError("Authentication required", STATUS.UNAUTHORIZED)
      );
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          "You do not have permission to perform this action",
          STATUS.FORBIDDEN
        )
      );
    }

    next();
  };
};
