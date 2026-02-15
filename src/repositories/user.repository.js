// src/repositories/user.repository.js
import { User } from "../models/user.model.js";

class UserRepository {
  findByEmail(email) {
    return User.findOne({ email });
  }

  /** Find by email and include password + refreshToken (hidden by default) */
  findByEmailWithSecrets(email) {
    return User.findOne({ email }).select("+password +refreshToken");
  }

  findById(id) {
    return User.findById(id);
  }

  /** Find by ID and include refreshToken (hidden by default) */
  findByIdWithRefreshToken(id) {
    return User.findById(id).select("+refreshToken");
  }

  create(data) {
    return User.create(data);
  }

  /** Persist a new refresh token for a user */
  async updateRefreshToken(userId, refreshToken) {
    return User.findByIdAndUpdate(userId, { refreshToken }, { new: true });
  }

  /** Clear the stored refresh token (logout / rotation) */
  async clearRefreshToken(userId) {
    return User.findByIdAndUpdate(userId, { refreshToken: null });
  }
}

export const userRepository = new UserRepository();
