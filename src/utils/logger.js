// src/utils/logger.js — Centralised Winston logger
import winston from "winston";
import { env } from "../config/env.js";

const { combine, timestamp, printf, colorize, errors, json } = winston.format;

// ─── Custom format for development (readable) ────────────────────
const devFormat = combine(
  colorize({ all: true }),
  timestamp({ format: "HH:mm:ss" }),
  errors({ stack: true }),
  printf(({ timestamp, level, message, stack, ...meta }) => {
    const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : "";
    return `${timestamp} ${level}: ${stack || message}${metaStr}`;
  })
);

// ─── JSON format for production (structured, machine-readable) ───
const prodFormat = combine(
  timestamp(),
  errors({ stack: true }),
  json()
);

const logger = winston.createLogger({
  level: env.NODE_ENV === "development" ? "debug" : "info",
  format: env.NODE_ENV === "development" ? devFormat : prodFormat,
  defaultMeta: { service: "arashan-backend" },
  transports: [
    // Console — always on
    new winston.transports.Console(),

    // File — errors only (production & development)
    new winston.transports.File({
      filename: "logs/error.log",
      level: "error",
      maxsize: 5 * 1024 * 1024, // 5 MB
      maxFiles: 5,
    }),

    // File — all logs (production only)
    ...(env.NODE_ENV === "production"
      ? [
          new winston.transports.File({
            filename: "logs/combined.log",
            maxsize: 10 * 1024 * 1024, // 10 MB
            maxFiles: 5,
          }),
        ]
      : []),
  ],
  // Don't crash on uncaught logging errors
  exitOnError: false,
});

// ─── Morgan stream adapter ───────────────────────────────────────
// Morgan writes a string; we pipe it into Winston at "http" level.
logger.morganStream = {
  write: (message) => {
    logger.http(message.trim());
  },
};

export default logger;
