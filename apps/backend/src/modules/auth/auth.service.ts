import { createHash, randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { SignOptions } from "jsonwebtoken";
import { env } from "../../config/env.js";
import { rolePermissions, type RoleCode } from "../../config/permissions.js";
import { prisma } from "../../database/prisma.js";
import { domainEvents } from "../../domain/domain-event.service.js";
import { AppError } from "../../errors/app-error.js";
import { AuthRepository } from "./auth.repository.js";

type DeviceInfo = {
  ipAddress?: string;
  userAgent?: string;
};

export class AuthService {
  constructor(private readonly repository = new AuthRepository()) {}

  async login(email: string, password: string, deviceInfo?: DeviceInfo) {
    const user = await this.repository.findUserByEmail(email);
    if (!user || !user.isActive) {
      await this.repository.createLoginHistory({
        userId: user?.id,
        success: false,
        ipAddress: deviceInfo?.ipAddress,
        userAgent: deviceInfo?.userAgent
      });
      throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatches) {
      await this.repository.createLoginHistory({
        userId: user.id,
        success: false,
        ipAddress: deviceInfo?.ipAddress,
        userAgent: deviceInfo?.userAgent
      });
      throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
    }

    const roleCode = user.role.code as RoleCode;
    const permissions = user.role.permissions.length
      ? user.role.permissions
      : rolePermissions[roleCode];

    const tokens = await this.issueTokens({
      id: user.id,
      email: user.email,
      role: roleCode,
      permissions
    }, deviceInfo);
    await this.repository.createLoginHistory({
      userId: user.id,
      success: true,
      ipAddress: deviceInfo?.ipAddress,
      userAgent: deviceInfo?.userAgent
    });
    return tokens;
  }

  async refresh(refreshToken: string, deviceInfo?: DeviceInfo) {
    try {
      const payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as {
        sub: string;
        email: string;
        role: RoleCode;
        permissions: string[];
      };
      const tokenHash = this.hashToken(refreshToken);
      const stored = await prisma.refreshToken.findUnique({ where: { tokenHash } });

      if (!stored) {
        throw new AppError(401, "INVALID_REFRESH_TOKEN", "Refresh token is invalid or expired.");
      }

      if (stored.revokedAt) {
        await prisma.refreshToken.updateMany({
          where: { userId: stored.userId, revokedAt: null },
          data: { revokedAt: new Date() }
        });
        await domainEvents.createAudit(prisma, {
          actionType: "REFRESH_TOKEN_REUSED",
          targetEntity: "RefreshToken",
          targetId: stored.id,
          actor: { userId: stored.userId, ipAddress: deviceInfo?.ipAddress, userAgent: deviceInfo?.userAgent },
          metadata: { reason: "Revoked refresh token was reused." }
        });
        throw new AppError(401, "REFRESH_TOKEN_REUSED", "Refresh token reuse was detected. All sessions were revoked.");
      }

      if (stored.expiresAt <= new Date()) {
        await prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } });
        throw new AppError(401, "INVALID_REFRESH_TOKEN", "Refresh token is invalid or expired.");
      }

      const user = await this.repository.findUserById(payload.sub);
      if (!user || !user.isActive) {
        throw new AppError(401, "INVALID_REFRESH_TOKEN", "Refresh token is invalid or expired.");
      }

      await prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } });
      await domainEvents.createAudit(prisma, {
        actionType: "TOKEN_REFRESH",
        targetEntity: "RefreshToken",
        targetId: stored.id,
        actor: { userId: stored.userId, ipAddress: deviceInfo?.ipAddress, userAgent: deviceInfo?.userAgent }
      });

      return this.issueTokens({
        id: payload.sub,
        email: payload.email,
        role: payload.role,
        permissions: payload.permissions
      }, deviceInfo);
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(401, "INVALID_REFRESH_TOKEN", "Refresh token is invalid or expired.");
    }
  }

  async logout(refreshToken: string, deviceInfo?: DeviceInfo) {
    const tokenHash = this.hashToken(refreshToken);
    const stored = await prisma.refreshToken.findUnique({ where: { tokenHash } });
    if (stored && !stored.revokedAt) {
      await prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } });
      await domainEvents.createAudit(prisma, {
        actionType: "LOGOUT",
        targetEntity: "RefreshToken",
        targetId: stored.id,
        actor: { userId: stored.userId, ipAddress: deviceInfo?.ipAddress, userAgent: deviceInfo?.userAgent }
      });
    }
    return { revoked: Boolean(stored) };
  }

  listLoginHistory(userId: string) {
    return this.repository.listLoginHistory(userId);
  }

  listActiveSessions(userId: string) {
    return this.repository.listActiveSessions(userId);
  }

  async revokeSession(userId: string, sessionId: string, deviceInfo?: DeviceInfo) {
    const session = await prisma.refreshToken.findFirst({ where: { id: sessionId, userId } });
    if (!session) throw new AppError(404, "SESSION_NOT_FOUND", "Active session was not found.");
    if (!session.revokedAt) {
      await prisma.refreshToken.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
      await domainEvents.createAudit(prisma, {
        actionType: "LOGOUT",
        targetEntity: "RefreshToken",
        targetId: session.id,
        actor: { userId, ipAddress: deviceInfo?.ipAddress, userAgent: deviceInfo?.userAgent },
        metadata: { revokedByUser: true }
      });
    }
    return { revoked: true };
  }

  async logoutAllDevices(userId: string, deviceInfo?: DeviceInfo) {
    const result = await prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
      data: { revokedAt: new Date() }
    });
    await domainEvents.createAudit(prisma, {
      actionType: "LOGOUT",
      targetEntity: "RefreshToken",
      actor: { userId, ipAddress: deviceInfo?.ipAddress, userAgent: deviceInfo?.userAgent },
      metadata: { logoutAllDevices: true, count: result.count }
    });
    return { revokedCount: result.count };
  }

  private async issueTokens(
    user: { id: string; email: string; role: RoleCode; permissions: string[] },
    deviceInfo?: DeviceInfo
  ) {
    const accessToken = jwt.sign(
      {
        email: user.email,
        role: user.role,
        permissions: user.permissions
      },
      env.JWT_ACCESS_SECRET,
      {
        subject: user.id,
        expiresIn: env.ACCESS_TOKEN_TTL as SignOptions["expiresIn"]
      }
    );

    const refreshToken = jwt.sign(
      {
        email: user.email,
        role: user.role,
        permissions: user.permissions
      },
      env.JWT_REFRESH_SECRET,
      {
        subject: user.id,
        jwtid: randomUUID(),
        expiresIn: env.REFRESH_TOKEN_TTL as SignOptions["expiresIn"]
      }
    );
    const decoded = jwt.decode(refreshToken) as { exp?: number } | null;
    const expiresAt = decoded?.exp ? new Date(decoded.exp * 1000) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: this.hashToken(refreshToken),
        expiresAt,
        deviceInfo: {
          ipAddress: deviceInfo?.ipAddress,
          userAgent: deviceInfo?.userAgent
        }
      }
    });

    return {
      accessToken,
      refreshToken,
      tokenType: "Bearer",
      expiresIn: env.ACCESS_TOKEN_TTL,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        permissions: user.permissions
      }
    };
  }

  private hashToken(token: string) {
    return createHash("sha256").update(token).digest("hex");
  }
}
