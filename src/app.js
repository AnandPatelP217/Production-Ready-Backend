import express from "express";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import mongoSanitize from "express-mongo-sanitize";
import { xss } from "express-xss-sanitizer";
import hpp from "hpp";
import compression from "compression";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import { STATUS } from "./constants/statusCodes.js";
import { errorHandler } from "./middlewares/error.middleware.js";
import { sendResponse } from "./utils/sendResponse.js";
import AppError from "./utils/AppError.js";
import logger from "./utils/logger.js";
import userRoutes from "./routes/user.route.js";

export const app = express();

// ─── TRUST PROXY ──────────────────────────────────────────────────
// Set to the number of proxies between the client and this server.
// Use 1 for a single reverse proxy (e.g. Nginx, AWS ALB). Never use `true` in production.
app.set("trust proxy", 1);

// ─── SECURITY HEADERS (helmet) ────────────────────────────────────
app.use(helmet());

// ─── CORS (strict) ────────────────────────────────────────────────
// Supports comma-separated ALLOWED_ORIGINS env var for multi-origin, or falls back to FRONTEND_URL
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(",").map((o) => o.trim())
  : [process.env.FRONTEND_URL].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser tools (Postman, curl) in development only
      if (!origin && process.env.NODE_ENV !== "production") {
        return callback(null, true);
      }
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(
        new AppError("CORS policy: This origin is not allowed", STATUS.FORBIDDEN)
      );
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// ─── RATE LIMITING ────────────────────────────────────────────────
// Applied to all /api routes — adjust windowMs / max per your needs
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // requests per IP per window
  standardHeaders: "draft-7", // RateLimit-* headers (latest spec)
  legacyHeaders: false, // Disable X-RateLimit-* headers
  message: {
    status: "fail",
    message: "Too many requests from this IP, please try again later.",
  },
});
app.use("/api/v1", apiLimiter);

// ─── BODY PARSERS ─────────────────────────────────────────────────
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true, limit: "10kb" }));
app.use(cookieParser());

// ─── DATA SANITIZATION ───────────────────────────────────────────
// Against NoSQL injection (strips $ and . from req.body / query / params)
app.use(mongoSanitize());
// Against XSS attacks (sanitises user input in body / query / params)
app.use(xss());

// ─── HTTP PARAMETER POLLUTION ─────────────────────────────────────
app.use(
  hpp({
    whitelist: [], // Add fields you intentionally allow duplicates for, e.g. ['sort', 'fields']
  })
);

// ─── RESPONSE COMPRESSION ─────────────────────────────────────────
app.use(compression());

// ─── REQUEST LOGGING (Morgan → Winston) ──────────────────────────
const morganFormat = process.env.NODE_ENV === "development" ? "dev" : "combined";
app.use(morgan(morganFormat, { stream: logger.morganStream }));

// ─── HEALTH CHECK ─────────────────────────────────────────────────
app.get("/", (req, res) => {
  sendResponse(res, STATUS.OK, "Backend Working", {
    data: "hello",
    yourIp: req.ip,
    timestamp: new Date().toISOString(),
  });
});

// ─── ROUTES (versioned: /api/v1) ──────────────────────────────────
app.use("/api/v1/users", userRoutes);

// ─── 404 HANDLER ──────────────────────────────────────────────────
app.use((req, res, next) => {
  next(new AppError(`Route ${req.originalUrl} not found`, STATUS.NOT_FOUND));
});

// ─── GLOBAL ERROR HANDLER (must be last) ──────────────────────────
app.use(errorHandler);
