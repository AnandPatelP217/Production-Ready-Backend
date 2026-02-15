// src/middlewares/error.middleware.js — Production-grade centralized error handler
import { STATUS } from "../constants/statusCodes.js";
import AppError from "../utils/AppError.js";
import logger from "../utils/logger.js";

// ─── Mongoose-specific error transformers ─────────────────────────
const handleCastError = (err) =>
  new AppError(`Invalid ${err.path}: ${err.value}`, STATUS.BAD_REQUEST);

const handleDuplicateKey = (err) => {
  const field = Object.keys(err.keyValue).join(", ");
  return new AppError(
    `Duplicate value for field: ${field}. Please use another value.`,
    STATUS.CONFLICT
  );
};

const handleValidationError = (err) => {
  const messages = Object.values(err.errors).map((e) => e.message);
  return new AppError(`Validation failed: ${messages.join(". ")}`, STATUS.BAD_REQUEST);
};

// ─── JWT errors ───────────────────────────────────────────────────
const handleJWTError = () =>
  new AppError("Invalid token. Please log in again.", STATUS.UNAUTHORIZED);

const handleJWTExpiredError = () =>
  new AppError("Token expired. Please log in again.", STATUS.UNAUTHORIZED);

// ─── Zod validation errors ────────────────────────────────────────
const handleZodError = (err) => {
  const messages = err.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
  return new AppError(`Validation failed: ${messages.join(". ")}`, STATUS.BAD_REQUEST);
};

// ─── Main handler ─────────────────────────────────────────────────
export const errorHandler = (err, req, res, _next) => {
  // Default values
  err.statusCode = err.statusCode || STATUS.INTERNAL_ERROR;
  err.message = err.message || "Something went wrong";

  // Log the error
  if (err.statusCode >= 500) {
    logger.error(`${err.statusCode} - ${err.message}`, {
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      stack: err.stack,
    });
  } else {
    logger.warn(`${err.statusCode} - ${err.message}`, {
      method: req.method,
      url: req.originalUrl,
    });
  }

  // In production, transform known errors into friendly AppErrors
  let error = err;

  if (err.name === "CastError") error = handleCastError(err);
  if (err.code === 11000) error = handleDuplicateKey(err);
  if (err.name === "ValidationError") error = handleValidationError(err);
  if (err.name === "JsonWebTokenError") error = handleJWTError();
  if (err.name === "TokenExpiredError") error = handleJWTExpiredError();
  if (err.name === "ZodError") error = handleZodError(err);

  // Build response
  const response = {
    success: false,
    status: error.statusCode || STATUS.INTERNAL_ERROR,
    message: error instanceof AppError
      ? error.message
      : process.env.NODE_ENV === "production"
        ? "Something went wrong"
        : err.message,
  };

  // Include stack trace in development only
  if (process.env.NODE_ENV !== "production") {
    response.stack = err.stack;
  }

  res.status(response.status).json(response);
};
