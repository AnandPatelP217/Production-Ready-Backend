// Env validation runs dotenv.config() internally — must be imported first
import { env } from "./config/env.js";
import { app } from "./app.js";
import { connectDB, disconnectDB } from "./config/db.js";
import logger from "./utils/logger.js";

const PORT = env.PORT;

connectDB(env.MONGO_URI);

const server = app.listen(PORT, () => {
  logger.info(`🚀 Server running on port ${PORT}`);
  logger.info(`📦 Environment: ${env.NODE_ENV}`);
});

server.timeout = 15000;

const gracefulShutdown = async (signal) => {
  logger.info(`${signal} received. Closing server gracefully...`);

  server.close(async (err) => {
    if (err) {
      logger.error("Error closing the server", err);
      process.exit(1);
    }

    await disconnectDB();
    logger.info("MongoDB connection closed.");
    logger.info("Server shut down gracefully.");
    process.exit(0);
  });
};

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

process.on("unhandledRejection", (err) => {
  logger.error("Unhandled Rejection:", err);
  gracefulShutdown("unhandledRejection");
});

process.on("uncaughtException", (err) => {
  logger.error("Uncaught Exception:", err);
  gracefulShutdown("uncaughtException");
});
