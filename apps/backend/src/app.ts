import cors from "cors";
import express, { type RequestHandler } from "express";
import helmet from "helmet";
import pinoHttpModule from "pino-http";
import { env } from "./config/env.js";
import { errorHandler } from "./middleware/error-handler.js";
import { apiRouter } from "./routes.js";
import { logger } from "./utils/logger.js";

const pinoHttp = pinoHttpModule as unknown as (options: { logger: typeof logger }) => RequestHandler;

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
  app.use(express.json({ limit: "1mb" }));
  app.use(pinoHttp({ logger }));

  app.use("/api/v1", apiRouter);
  app.use(errorHandler);

  return app;
}
