// src/constants/auth.js — centralised auth configuration

export const AUTH = {
  // JWT expiration durations
  ACCESS_TOKEN_EXPIRY: "15m", // 15 minutes
  REFRESH_TOKEN_EXPIRY: "7d", // 7 days

  // Cookie settings for refresh token
  REFRESH_COOKIE_NAME: "refreshToken",
  REFRESH_COOKIE_OPTIONS: {
    httpOnly: true, // Prevents client-side JS from reading the cookie
    secure: process.env.NODE_ENV === "production", // HTTPS only in production
    sameSite: "strict", // CSRF protection
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in ms (matches REFRESH_TOKEN_EXPIRY)
    path: "/", // Cookie available on all routes
  },

  // bcrypt
  SALT_ROUNDS: 12,
};
