// src/utils/asyncHandler.js
// Wraps an async controller so thrown errors are forwarded to next() automatically.
// Eliminates repetitive try/catch blocks in every controller function.

export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
