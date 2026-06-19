import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { AppError } from "../errors/app-error.js";

type AccessTokenPayload = {
  sub: string;
  email: string;
  role: string;
  permissions: string[];
};

export const authenticate: RequestHandler = (req, _res, next) => {
  const header = req.header("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7) : undefined;

  if (!token) {
    return next(new AppError(401, "UNAUTHENTICATED", "Access token is required."));
  }

  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;
    req.user = {
      id: payload.sub,
      email: payload.email,
      role: payload.role as Express.User["role"],
      permissions: payload.permissions
    };
    return next();
  } catch {
    return next(new AppError(401, "INVALID_TOKEN", "Access token is invalid or expired."));
  }
};
