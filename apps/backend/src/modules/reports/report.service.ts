import type { AuditActionType, Prisma, ReportExportFormat, ReportType, TimelineEventType } from "@prisma/client";
import { prisma } from "../../database/prisma.js";
import { domainEvents } from "../../domain/domain-event.service.js";
import { AppError } from "../../errors/app-error.js";
import { caseAccess } from "../../security/case-access.service.js";
import { paginated, parsePagination } from "../../utils/pagination.js";
import type { DbClient } from "../cases/case.repository.js";
import { JsonExporter } from "./exporters/json-exporter.js";
import { PdfExporter } from "./exporters/pdf-exporter.js";
import type { ReportExporter } from "./exporters/report-exporter.js";
import { ReportRepository } from "./report.repository.js";

type ActorContext = {
  userId: string;
  ipAddress?: string;
  userAgent?: string;
};

export class ReportService {
  constructor(private readonly repository = new ReportRepository()) {}

  async list(filters: { caseId?: string; reportType?: string }, user: Express.User, query: unknown) {
    if (filters.caseId) await caseAccess.assertCanAccessPublicCaseId(filters.caseId, user);
    const pagination = parsePagination(query, ["generatedAt", "reportType", "version", "status"], "generatedAt");
    const result = await this.repository.list(
      { ...filters, caseWhere: filters.caseId ? undefined : caseAccess.caseScopeWhere(user) },
      pagination
    );
    return paginated(result.data, result.total, pagination);
  }

  get(id: string) {
    return this.repository.findById(id);
  }

  async generate(input: { caseId: string; reportType: ReportType }, actor: ActorContext) {
    return prisma.$transaction(async (tx) => {
      const caseData = await this.loadCaseData(tx, input.caseId);
      const version = await this.nextVersion(tx, caseData.id, input.reportType);
      const content = this.buildContent(input.reportType, caseData);
      const report = await tx.report.create({
        data: {
          caseId: caseData.id,
          reportType: input.reportType,
          generatedBy: actor.userId,
          contentJson: content as Prisma.InputJsonValue,
          version
        }
      });

      const timelineType: TimelineEventType =
        input.reportType === "COURT_SUBMISSION_PACKAGE" ? "COURT_PACKAGE_GENERATED" : "REPORT_GENERATED";
      const auditType: AuditActionType =
        input.reportType === "COURT_SUBMISSION_PACKAGE" ? "COURT_PACKAGE_GENERATED" : "REPORT_GENERATED";

      await this.writeTimeline(tx, caseData.id, timelineType, `${input.reportType} generated`, actor.userId, {
        reportId: report.id,
        version
      });
      await this.writeAudit(tx, auditType, "Report", report.id, actor, caseData.id, {
        reportType: input.reportType,
        version
      });
      return this.repository.findById(report.id, tx);
    });
  }

  async export(id: string, format: ReportExportFormat, actor: ActorContext) {
    return prisma.$transaction(async (tx) => {
      const report = await this.repository.findById(id, tx);
      if (!report) throw new AppError(404, "REPORT_NOT_FOUND", "Report was not found.");
      const exporter = this.getExporter(format);
      const result = await exporter.export({
        reportId: report.id,
        reportType: report.reportType,
        version: report.version,
        content: report.contentJson
      });
      const exported = await tx.reportExport.create({
        data: {
          reportId: report.id,
          format,
          storagePath: result.storagePath,
          exportedBy: actor.userId
        }
      });
      await tx.report.update({ where: { id: report.id }, data: { status: "EXPORTED" } });
      await this.writeTimeline(tx, report.caseId, "REPORT_EXPORTED", `${report.reportType} exported`, actor.userId, {
        reportId: report.id,
        format
      });
      await this.writeAudit(tx, "REPORT_EXPORTED", "ReportExport", exported.id, actor, report.caseId, {
        reportId: report.id,
        format
      });
      return exported;
    });
  }

  private getExporter(format: ReportExportFormat): ReportExporter {
    return format === "JSON" ? new JsonExporter() : new PdfExporter();
  }

  private async nextVersion(tx: DbClient, caseId: string, reportType: ReportType) {
    const latest = await tx.report.findFirst({
      where: { caseId, reportType },
      orderBy: { version: "desc" }
    });
    return (latest?.version ?? 0) + 1;
  }

  private async loadCaseData(tx: DbClient, publicCaseId: string) {
    const caseData = await tx.case.findUnique({
      where: { caseId: publicCaseId },
      include: {
        createdBy: true,
        assignments: { include: { user: { include: { role: true } } } },
        victims: true,
        suspects: true,
        witnesses: true,
        notes: { include: { author: true }, orderBy: { createdAt: "desc" } },
        tasks: { include: { createdBy: true, assignedTo: true }, orderBy: { createdAt: "desc" } },
        evidence: {
          include: {
            currentHolder: true,
            collectionOfficer: true,
            transfers: { include: { fromOfficer: true, toOfficer: true }, orderBy: { timestamp: "asc" } },
            files: { include: { hash: true } },
            hashes: true
          }
        },
        crimeSceneSessions: {
          include: {
            officer: true,
            checklistItems: { orderBy: { sortOrder: "asc" } },
            photos: true,
            voiceNotes: true
          },
          orderBy: { startedAt: "desc" }
        },
        timelineEvents: { include: { actor: true }, orderBy: { occurredAt: "asc" } },
        auditLogs: { include: { user: true }, orderBy: { createdAt: "desc" } }
      }
    });
    if (!caseData) throw new AppError(404, "CASE_NOT_FOUND", "Case was not found.");
    return caseData;
  }

  private buildContent(reportType: ReportType, caseData: Awaited<ReturnType<ReportService["loadCaseData"]>>) {
    const caseSummary = {
      caseInformation: {
        caseId: caseData.caseId,
        title: caseData.title,
        description: caseData.description,
        crimeType: caseData.crimeType,
        priority: caseData.priority,
        status: caseData.status,
        location: caseData.location,
        createdAt: caseData.createdAt
      },
      assignedOfficers: caseData.assignments.map((item) => ({
        name: item.user.fullName,
        email: item.user.email,
        role: item.user.role.name,
        status: item.status
      })),
      victims: caseData.victims,
      suspects: caseData.suspects,
      witnesses: caseData.witnesses
    };

    const evidenceReport = {
      evidenceList: caseData.evidence.map((item) => ({
        evidenceId: item.evidenceId,
        title: item.title,
        type: item.evidenceType,
        status: item.status,
        currentHolder: item.currentHolder.fullName,
        chainOfCustody: item.transfers.map((transfer) => ({
          from: transfer.fromOfficer.fullName,
          to: transfer.toOfficer.fullName,
          timestamp: transfer.timestamp,
          reason: transfer.reason,
          notes: transfer.notes
        })),
        verificationResults: item.hashes.map((hash) => ({
          algorithm: hash.algorithm,
          hashValue: hash.hashValue,
          integrityStatus: hash.integrityStatus,
          authenticityStatus: hash.authenticityStatus,
          duplicate: hash.isDuplicate
        }))
      }))
    };

    const timelineReport = {
      events: caseData.timelineEvents.map((event) => ({
        eventType: event.eventType,
        title: event.title,
        description: event.description,
        actor: event.actor?.fullName,
        occurredAt: event.occurredAt,
        metadata: event.metadata
      }))
    };

    const witnessReport = {
      witnesses: caseData.witnesses.map((witness) => ({
        fullName: witness.fullName,
        phone: witness.phone,
        address: witness.address,
        status: witness.status,
        statementMetadata: witness.statement ? { hasStatement: true, length: witness.statement.length } : { hasStatement: false },
        interviewHistory: caseData.notes.filter((note) => note.body.toLowerCase().includes(witness.fullName.toLowerCase()))
      }))
    };

    const officerActivityReport = {
      assignedTasks: caseData.tasks.filter((task) => task.status !== "COMPLETED"),
      completedTasks: caseData.tasks.filter((task) => task.status === "COMPLETED"),
      timelineActions: timelineReport.events,
      evidenceActions: caseData.auditLogs.filter((audit) => audit.targetEntity.toLowerCase().includes("evidence"))
    };

    const investigationReport = {
      caseSummary,
      timeline: timelineReport,
      evidence: evidenceReport,
      witnesses: witnessReport,
      suspects: caseData.suspects,
      crimeSceneData: caseData.crimeSceneSessions
    };

    const courtSubmissionPackage = {
      investigationReport,
      evidenceReport,
      witnessReport,
      timelineReport
    };

    const reports = {
      CASE_SUMMARY: caseSummary,
      EVIDENCE_REPORT: evidenceReport,
      TIMELINE_REPORT: timelineReport,
      WITNESS_REPORT: witnessReport,
      OFFICER_ACTIVITY_REPORT: officerActivityReport,
      INVESTIGATION_REPORT: investigationReport,
      COURT_SUBMISSION_PACKAGE: courtSubmissionPackage
    };

    return {
      reportType,
      generatedAt: new Date().toISOString(),
      content: reports[reportType]
    };
  }

  private writeTimeline(
    tx: DbClient,
    caseInternalId: string,
    eventType: TimelineEventType,
    title: string,
    actorId?: string,
    metadata?: Prisma.InputJsonValue
  ) {
    return domainEvents.createTimeline(tx, { caseId: caseInternalId, eventType, title, actorId, metadata });
  }

  private writeAudit(
    tx: DbClient,
    actionType: AuditActionType,
    targetEntity: string,
    targetId: string | undefined,
    actor: ActorContext,
    caseInternalId?: string,
    metadata?: Prisma.InputJsonValue
  ) {
    return domainEvents.createAudit(tx, { actionType, targetEntity, targetId, actor, caseId: caseInternalId, metadata });
  }
}
