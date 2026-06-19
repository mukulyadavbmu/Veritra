import type { RequestHandler } from "express";
import { AppError } from "../errors/app-error.js";

export function authorize(requiredPermissions: string[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError(401, "UNAUTHENTICATED", "Authentication is required."));
    }

    const hasPermissions = requiredPermissions.every((permission) =>
      req.user?.permissions.includes(permission)
    );

    if (!hasPermissions) {
      return next(new AppError(403, "FORBIDDEN", "You do not have permission to perform this action."));
    }

    return next();
  };
}
