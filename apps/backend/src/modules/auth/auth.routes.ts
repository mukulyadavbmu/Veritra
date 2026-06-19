import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { validate } from "../../middleware/validate.js";
import { activeSessions, login, loginHistory, logout, logoutAllDevices, me, refresh, revokeSession } from "./auth.controller.js";
import { loginSchema, refreshTokenSchema } from "./auth.schemas.js";

export const authRouter = Router();

authRouter.post("/login", validate(loginSchema), login);
authRouter.post("/refresh", validate(refreshTokenSchema), refresh);
authRouter.post("/logout", validate(refreshTokenSchema), logout);
authRouter.get("/me", authenticate, me);
authRouter.get("/login-history", authenticate, loginHistory);
authRouter.get("/sessions", authenticate, activeSessions);
authRouter.delete("/sessions/:sessionId", authenticate, revokeSession);
authRouter.post("/sessions/logout-all", authenticate, logoutAllDevices);
