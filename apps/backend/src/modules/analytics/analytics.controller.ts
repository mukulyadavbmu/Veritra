import type { RequestHandler } from "express";
import { AnalyticsRefreshService } from "./analytics-refresh.service.js";
import { AnalyticsService } from "./analytics.service.js";

const service = new AnalyticsService();
const refreshService = new AnalyticsRefreshService();

export const overview: RequestHandler = async (_req, res, next) => {
  try {
    return res.status(200).json({ data: await service.overview() });
  } catch (error) {
    return next(error);
  }
};

export const cases: RequestHandler = async (_req, res, next) => {
  try {
    return res.status(200).json({ data: await service.cases() });
  } catch (error) {
    return next(error);
  }
};

export const officers: RequestHandler = async (_req, res, next) => {
  try {
    return res.status(200).json({ data: await service.officers() });
  } catch (error) {
    return next(error);
  }
};

export const investigations: RequestHandler = async (_req, res, next) => {
  try {
    return res.status(200).json({ data: await service.investigations() });
  } catch (error) {
    return next(error);
  }
};

export const crime: RequestHandler = async (_req, res, next) => {
  try {
    return res.status(200).json({ data: await service.crime() });
  } catch (error) {
    return next(error);
  }
};

export const refreshAnalytics: RequestHandler = async (_req, res, next) => {
  try {
    return res.status(200).json({ data: await refreshService.refreshAll() });
  } catch (error) {
    return next(error);
  }
};
