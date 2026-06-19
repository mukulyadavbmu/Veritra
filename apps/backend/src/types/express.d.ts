import type { RoleCode } from "../config/permissions.js";

declare global {
  namespace Express {
    interface User {
      id: string;
      email: string;
      role: RoleCode;
      permissions: string[];
    }

    interface Request {
      user?: User;
    }
  }
}
