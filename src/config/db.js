import mongoose from "mongoose";
import logger from "../utils/logger.js";

export const connectDB = async (MONGO_URI) => {
  try {
    const conn = await mongoose.connect(MONGO_URI);

    logger.info(`Database connected: ${conn.connection.host}`);
    logger.info(`Database name: ${conn.connection.name}`);

    mongoose.connection.on("disconnected", () => {
      logger.warn("Database disconnected");
    });

    mongoose.connection.on("error", (err) => {
      logger.error("Database error:", err);
    });
  } catch (error) {
    logger.error(`DB connection failed: ${error.message}`);
    process.exit(1);
  }
};

export const disconnectDB = async () => {
  try {
    await mongoose.connection.close();
    logger.info("Database connection closed cleanly");
  } catch (error) {
    logger.error("Error closing database connection:", error);
  }
};
