import type { IntelligenceEntityType, Prisma } from "@prisma/client";
import { prisma } from "../../database/prisma.js";
import type { PaginationQuery } from "../../utils/pagination.js";
import type { DbClient } from "../cases/case.repository.js";

export class IntelligenceRepository {
  // ================================================================
  // Similarity Index
  // ================================================================

  upsertSimilarityIndex(
    caseInternalId: string,
    data: {
      crimeType: string;
      keywords: string[];
      locationCity?: string;
      locationState?: string;
      evidenceTypes: string[];
      suspectNames: string[];
      suspectPhones: string[];
      caseDate: Date;
    },
    db: DbClient = prisma
  ) {
    return db.caseSimilarityIndex.upsert({
      where: { caseId: caseInternalId },
      create: { caseId: caseInternalId, ...data },
      update: { ...data }
    });
  }

  findAllSimilarityIndexes(db: DbClient = prisma) {
    return db.caseSimilarityIndex.findMany({
      include: {
        case: {
          select: { caseId: true, title: true, status: true, priority: true }
        }
      }
    });
  }

  findSimilarityIndexByCaseId(caseInternalId: string, db: DbClient = prisma) {
    return db.caseSimilarityIndex.findUnique({
      where: { caseId: caseInternalId },
      include: {
        case: {
          select: { caseId: true, title: true, status: true, priority: true }
        }
      }
    });
  }

  async saveSimilarityResults(
    results: Array<{
      sourceCaseId: string;
      targetCaseId: string;
      similarityScore: number;
      factors: Prisma.InputJsonValue;
    }>,
    db: DbClient = prisma
  ) {
    for (const result of results) {
      await db.caseSimilarityResult.upsert({
        where: {
          sourceCaseId_targetCaseId: {
            sourceCaseId: result.sourceCaseId,
            targetCaseId: result.targetCaseId
          }
        },
        create: result,
        update: {
          similarityScore: result.similarityScore,
          factors: result.factors,
          computedAt: new Date()
        }
      });
    }
  }

  getSimilarityResults(caseInternalId: string, limit = 10, db: DbClient = prisma) {
    return db.caseSimilarityResult.findMany({
      where: {
        sourceCaseId: caseInternalId,
        similarityScore: { gt: 0 }
      },
      orderBy: { similarityScore: "desc" },
      take: limit,
      include: {
        targetCase: {
          include: {
            case: {
              select: {
                caseId: true,
                title: true,
                crimeType: true,
                status: true,
                priority: true,
                createdAt: true,
                location: true
              }
            }
          }
        }
      }
    });
  }

  // ================================================================
  // Entities & Links
  // ================================================================

  upsertEntity(
    entityType: IntelligenceEntityType,
    value: string,
    label: string | undefined,
    confidenceScore: number,
    metadata: Prisma.InputJsonValue | undefined,
    db: DbClient = prisma
  ) {
    return db.intelligenceEntity.upsert({
      where: { entityType_value: { entityType, value } },
      create: { entityType, value, label, confidenceScore, metadata },
      update: {
        label: label ?? undefined,
        confidenceScore,
        metadata: metadata ?? undefined
      }
    });
  }

  createEntityLink(
    data: {
      entityId: string;
      caseId: string;
      linkReason: string;
      edgeType: string;
      sourceTable: string;
      sourceId: string;
    },
    db: DbClient = prisma
  ) {
    return db.entityLink.upsert({
      where: {
        entityId_caseId_linkReason_sourceId: {
          entityId: data.entityId,
          caseId: data.caseId,
          linkReason: data.linkReason,
          sourceId: data.sourceId
        }
      },
      create: data,
      update: { edgeType: data.edgeType }
    });
  }

  getEntityById(entityId: string, db: DbClient = prisma) {
    return db.intelligenceEntity.findUnique({
      where: { id: entityId },
      include: {
        links: {
          include: {
            case: {
              select: {
                caseId: true,
                title: true,
                crimeType: true,
                status: true,
                priority: true,
                createdAt: true,
                location: true
              }
            }
          },
          orderBy: { createdAt: "desc" }
        }
      }
    });
  }

  async listEntities(caseWhere: Prisma.CaseWhereInput, pagination: PaginationQuery & { skip: number; take: number; orderBy: Record<string, "asc" | "desc"> }, db: DbClient = prisma) {
    const where: Prisma.IntelligenceEntityWhereInput = {
      links: {
        some: {
          case: caseWhere
        }
      }
    };
    const [data, total] = await Promise.all([
      db.intelligenceEntity.findMany({
        where,
        skip: pagination.skip,
        take: pagination.take,
        orderBy: pagination.orderBy,
        include: {
          links: {
            where: { case: caseWhere },
            include: {
              case: {
                select: { caseId: true, title: true, crimeType: true, status: true, priority: true }
              }
            },
            orderBy: { createdAt: "desc" }
          }
        }
      }),
      db.intelligenceEntity.count({ where })
    ]);
    return { data, total };
  }

  getLinkedEntitiesForCase(caseInternalId: string, db: DbClient = prisma) {
    return db.entityLink.findMany({
      where: { caseId: caseInternalId },
      include: {
        entity: {
          include: {
            links: {
              where: { caseId: { not: caseInternalId } },
              include: {
                case: {
                  select: {
                    caseId: true,
                    title: true,
                    crimeType: true,
                    status: true,
                    priority: true
                  }
                }
              },
              orderBy: { createdAt: "desc" }
            }
          }
        }
      },
      orderBy: { createdAt: "desc" }
    });
  }

  // ================================================================
  // Graph Snapshot Cache
  // ================================================================

  getGraphSnapshot(caseInternalId: string, db: DbClient = prisma) {
    return db.graphSnapshotCache.findUnique({
      where: { caseId: caseInternalId }
    });
  }

  upsertGraphSnapshot(
    caseInternalId: string,
    data: {
      nodesJson: Prisma.InputJsonValue;
      edgesJson: Prisma.InputJsonValue;
      nodeCount: number;
      edgeCount: number;
      expiresAt: Date;
    },
    db: DbClient = prisma
  ) {
    return db.graphSnapshotCache.upsert({
      where: { caseId: caseInternalId },
      create: { caseId: caseInternalId, ...data },
      update: { ...data, builtAt: new Date() }
    });
  }

  // ================================================================
  // Investigation Recommendations (placeholder)
  // ================================================================

  getRecommendations(caseInternalId: string, db: DbClient = prisma) {
    return db.investigationRecommendation.findMany({
      where: { caseId: caseInternalId },
      orderBy: [{ priority: "asc" }, { createdAt: "desc" }]
    });
  }

  createRecommendation(
    data: {
      caseId: string;
      title: string;
      description?: string;
      category: string;
      priority: string;
      metadata?: Prisma.InputJsonValue;
    },
    db: DbClient = prisma
  ) {
    return db.investigationRecommendation.create({ data });
  }
}
