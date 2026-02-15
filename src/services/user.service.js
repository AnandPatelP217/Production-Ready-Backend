// src/services/user.service.js
import jwt from "jsonwebtoken";
import { userRepository } from "../repositories/user.repository.js";
import { AUTH } from "../constants/auth.js";
import { STATUS } from "../constants/statusCodes.js";
import AppError from "../utils/AppError.js";

class UserService {
  // ─── HELPERS: token generation ────────────────────────────────
  _generateAccessToken(user) {
    return jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: AUTH.ACCESS_TOKEN_EXPIRY }
    );
  }

  _generateRefreshToken(user) {
    return jwt.sign(
      { userId: user._id },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: AUTH.REFRESH_TOKEN_EXPIRY }
    );
  }

  _sanitizeUser(user) {
    return {
      id: user._id,
      email: user.email,
      role: user.role,
    };
  }

  // ─── REGISTER ─────────────────────────────────────────────────
  async register({ email, password }) {
    const existing = await userRepository.findByEmail(email);
    if (existing) {
      throw new AppError("Email already registered", STATUS.CONFLICT);
    }

    // Password hashing is handled by the pre-save hook in the model (12 salt rounds)
    const user = await userRepository.create({ email, password });

    const accessToken = this._generateAccessToken(user);
    const refreshToken = this._generateRefreshToken(user);

    // Persist refresh token in DB
    await userRepository.updateRefreshToken(user._id, refreshToken);

    return {
      accessToken,
      refreshToken,
      user: this._sanitizeUser(user),
    };
  }

  // ─── LOGIN ────────────────────────────────────────────────────
  async login({ email, password }) {
    const user = await userRepository.findByEmailWithSecrets(email);
    if (!user) {
      throw new AppError("Invalid email or password", STATUS.UNAUTHORIZED);
    }

    const isValid = await user.comparePassword(password);
    if (!isValid) {
      throw new AppError("Invalid email or password", STATUS.UNAUTHORIZED);
    }

    const accessToken = this._generateAccessToken(user);
    const refreshToken = this._generateRefreshToken(user);

    await userRepository.updateRefreshToken(user._id, refreshToken);

    return {
      accessToken,
      refreshToken,
      user: this._sanitizeUser(user),
    };
  }

  // ─── REFRESH TOKEN ───────────────────────────────────────────
  async refreshToken(oldRefreshToken) {
    if (!oldRefreshToken) {
      throw new AppError("Refresh token is required", STATUS.UNAUTHORIZED);
    }

    // Verify the refresh token signature
    let payload;
    try {
      payload = jwt.verify(oldRefreshToken, process.env.JWT_REFRESH_SECRET);
    } catch {
      throw new AppError("Invalid or expired refresh token", STATUS.UNAUTHORIZED);
    }

    // Check the token matches what's stored in DB (prevents reuse after rotation)
    const user = await userRepository.findByIdWithRefreshToken(payload.userId);
    if (!user || user.refreshToken !== oldRefreshToken) {
      // Possible token theft — clear all refresh tokens for this user
      if (user) await userRepository.clearRefreshToken(user._id);
      throw new AppError("Refresh token is invalid — please log in again", STATUS.UNAUTHORIZED);
    }

    // Rotate: issue new pair
    const accessToken = this._generateAccessToken(user);
    const refreshToken = this._generateRefreshToken(user);

    await userRepository.updateRefreshToken(user._id, refreshToken);

    return { accessToken, refreshToken };
  }

  // ─── LOGOUT ───────────────────────────────────────────────────
  async logout(userId) {
    await userRepository.clearRefreshToken(userId);
  }

  // ─── CREATE USER (admin only) ─────────────────────────────────
  async createUser({ email, password, role }) {
    const existing = await userRepository.findByEmail(email);
    if (existing) {
      throw new AppError("Email already registered", STATUS.CONFLICT);
    }

    const user = await userRepository.create({ email, password, role });
    return this._sanitizeUser(user);
  }
}

export const userService = new UserService();
