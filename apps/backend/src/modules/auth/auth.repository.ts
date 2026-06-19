import { prisma } from "../../database/prisma.js";

export class AuthRepository {
  findUserByEmail(email: string) {
    return prisma.user.findUnique({
      where: { email },
      include: { role: true }
    });
  }

  findUserById(id: string) {
    return prisma.user.findUnique({
      where: { id },
      include: { role: true }
    });
  }

  createLoginHistory(input: {
    userId?: string;
    success: boolean;
    ipAddress?: string;
    userAgent?: string;
  }) {
    return prisma.loginHistory.create({
      data: {
        userId: input.userId,
        success: input.success,
        ipAddress: input.ipAddress,
        userAgent: input.userAgent
      }
    });
  }

  listLoginHistory(userId: string) {
    return prisma.loginHistory.findMany({
      where: { userId },
      orderBy: { loginTime: "desc" },
      take: 100
    });
  }

  listActiveSessions(userId: string) {
    return prisma.refreshToken.findMany({
      where: {
        userId,
        revokedAt: null,
        expiresAt: { gt: new Date() }
      },
      select: {
        id: true,
        issuedAt: true,
        expiresAt: true,
        deviceInfo: true
      },
      orderBy: { issuedAt: "desc" }
    });
  }
}
