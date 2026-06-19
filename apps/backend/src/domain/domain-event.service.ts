import type { AuditActionType, Prisma, TimelineEventType } from "@prisma/client";
import { prisma } from "../database/prisma.js";

export type DbClient = Prisma.TransactionClient | typeof prisma;

export type ActorContext = {
  userId?: string;
  ipAddress?: string;
  userAgent?: string;
};

export class DomainEventService {
  createTimeline(
    db: DbClient,
    input: {
      caseId: string;
      eventType: TimelineEventType;
      title: string;
      description?: string;
      actorId?: string;
      metadata?: Prisma.InputJsonValue;
    }
  ) {
    return db.timelineEvent.create({
      data: {
        caseId: input.caseId,
        eventType: input.eventType,
        title: input.title,
        description: input.description,
        actorId: input.actorId,
        metadata: input.metadata
      }
    });
  }

  createAudit(
    db: DbClient,
    input: {
      actionType: AuditActionType;
      targetEntity: string;
      targetId?: string;
      actor?: ActorContext;
      caseId?: string;
      metadata?: Prisma.InputJsonValue;
    }
  ) {
    return db.auditLog.create({
      data: {
        actionType: input.actionType,
        userId: input.actor?.userId,
        caseId: input.caseId,
        targetEntity: input.targetEntity,
        targetId: input.targetId,
        ipAddress: input.actor?.ipAddress,
        userAgent: input.actor?.userAgent,
        metadata: input.metadata
      }
    });
  }

  async record(
    db: DbClient,
    input: {
      timeline?: Parameters<DomainEventService["createTimeline"]>[1];
      audit?: Parameters<DomainEventService["createAudit"]>[1];
    }
  ) {
    const writes = [];
    if (input.timeline) writes.push(this.createTimeline(db, input.timeline));
    if (input.audit) writes.push(this.createAudit(db, input.audit));
    return Promise.all(writes);
  }
}

export const domainEvents = new DomainEventService();
