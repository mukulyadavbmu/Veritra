import type { RequestHandler } from "express";
import { UserService } from "./user.service.js";

const service = new UserService();

export const listAssignableUsers: RequestHandler = async (_req, res, next) => {
  try {
    return res.status(200).json({ data: await service.listAssignableUsers() });
  } catch (error) {
    return next(error);
  }
};
