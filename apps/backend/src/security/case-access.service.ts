import type { Prisma } from "@prisma/client";
import { prisma } from "../database/prisma.js";
import { AppError } from "../errors/app-error.js";

export class CaseAccessService {
  canAccessAllCases(user: Express.User) {
    return user.role === "ADMIN" || user.role === "SHO";
  }

  caseScopeWhere(user: Express.User): Prisma.CaseWhereInput {
    if (this.canAccessAllCases(user)) return {};
    return {
      OR: [
        { createdById: user.id },
        {
          assignments: {
            some: {
              userId: user.id,
              status: "ACTIVE"
            }
          }
        }
      ]
    };
  }

  async assertCanAccessPublicCaseId(caseId: string, user?: Express.User) {
    if (!user) throw new AppError(401, "UNAUTHENTICATED", "Access token is required.");
    const found = await prisma.case.findFirst({
      where: {
        caseId,
        ...this.caseScopeWhere(user)
      },
      select: { id: true, caseId: true }
    });
    if (!found) {
      throw new AppError(403, "CASE_ACCESS_DENIED", "You do not have access to this case.");
    }
    return found;
  }

  async assertCanAccessInternalCaseId(caseId: string, user?: Express.User) {
    if (!user) throw new AppError(401, "UNAUTHENTICATED", "Access token is required.");
    const found = await prisma.case.findFirst({
      where: {
        id: caseId,
        ...this.caseScopeWhere(user)
      },
      select: { id: true, caseId: true }
    });
    if (!found) {
      throw new AppError(403, "CASE_ACCESS_DENIED", "You do not have access to this case.");
    }
    return found;
  }
}

export const caseAccess = new CaseAccessService();
