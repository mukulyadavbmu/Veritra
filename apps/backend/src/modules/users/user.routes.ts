import { Router } from "express";
import { permissions } from "../../config/permissions.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { listAssignableUsers } from "./user.controller.js";

export const userRouter = Router();

userRouter.use(authenticate);
userRouter.get("/assignable", authorize([permissions.USERS_READ]), listAssignableUsers);
