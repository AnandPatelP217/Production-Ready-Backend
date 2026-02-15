import AppError from "../utils/AppError.js";
import { STATUS } from "../constants/statusCodes.js";

/**
 * Zod validation middleware.
 * Usage: validate(myZodSchema)
 *
 * Validates req.body by default. Pass { source: "query" } or { source: "params" }
 * to validate other parts of the request.
 */
export const validate =
  (schema, { source = "body" } = {}) =>
  (req, _res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      const messages = result.error.issues
        .map((i) => `${i.path.join(".") || source}: ${i.message}`)
        .join(". ");
      return next(new AppError(messages, STATUS.BAD_REQUEST));
    }

    // Replace with parsed + coerced data (Zod transforms applied)
    req[source] = result.data;
    next();
  };
