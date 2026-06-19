import type { RequestHandler } from "express";
import { AuthService } from "./auth.service.js";

const service = new AuthService();

function deviceInfo(req: Parameters<RequestHandler>[0]) {
  return {
    ipAddress: req.ip,
    userAgent: req.get("user-agent")
  };
}

export const login: RequestHandler = async (req, res, next) => {
  try {
    const result = await service.login(req.body.email, req.body.password, deviceInfo(req));
    return res.status(200).json({ data: result });
  } catch (error) {
    return next(error);
  }
};

export const refresh: RequestHandler = async (req, res, next) => {
  try {
    const result = await service.refresh(req.body.refreshToken, deviceInfo(req));
    return res.status(200).json({ data: result });
  } catch (error) {
    return next(error);
  }
};

export const logout: RequestHandler = async (req, res, next) => {
  try {
    const result = await service.logout(req.body.refreshToken, deviceInfo(req));
    return res.status(200).json({ data: result });
  } catch (error) {
    return next(error);
  }
};

export const me: RequestHandler = (req, res) => {
  return res.status(200).json({ data: { user: req.user } });
};

export const loginHistory: RequestHandler = async (req, res, next) => {
  try {
    return res.status(200).json({ data: await service.listLoginHistory(req.user!.id) });
  } catch (error) {
    return next(error);
  }
};

export const activeSessions: RequestHandler = async (req, res, next) => {
  try {
    return res.status(200).json({ data: await service.listActiveSessions(req.user!.id) });
  } catch (error) {
    return next(error);
  }
};

export const revokeSession: RequestHandler = async (req, res, next) => {
  try {
    return res.status(200).json({ data: await service.revokeSession(req.user!.id, String(req.params.sessionId), deviceInfo(req)) });
  } catch (error) {
    return next(error);
  }
};

export const logoutAllDevices: RequestHandler = async (req, res, next) => {
  try {
    return res.status(200).json({ data: await service.logoutAllDevices(req.user!.id, deviceInfo(req)) });
  } catch (error) {
    return next(error);
  }
};
