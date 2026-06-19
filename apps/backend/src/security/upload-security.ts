import type { RequestHandler } from "express";
import type { AuditActionType } from "@prisma/client";
import { prisma } from "../database/prisma.js";
import { AppError } from "../errors/app-error.js";

type UploadPolicyName = "evidence" | "portalDocument" | "missingPersonLead";

type UploadPolicy = {
  maxBytes: number;
  allowedMimeTypes: Set<string>;
};

const commonDocuments = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/plain"
];

const commonImages = ["image/jpeg", "image/png", "image/gif", "image/webp"];
const commonAudio = ["audio/mpeg", "audio/mp3", "audio/wav", "audio/x-wav", "audio/webm"];
const commonVideo = ["video/mp4", "video/webm", "video/quicktime"];

export const uploadPolicies: Record<UploadPolicyName, UploadPolicy> = {
  evidence: {
    maxBytes: 100 * 1024 * 1024,
    allowedMimeTypes: new Set([...commonDocuments, ...commonImages, ...commonAudio, ...commonVideo])
  },
  portalDocument: {
    maxBytes: 25 * 1024 * 1024,
    allowedMimeTypes: new Set([...commonDocuments, ...commonImages])
  },
  missingPersonLead: {
    maxBytes: 50 * 1024 * 1024,
    allowedMimeTypes: new Set([...commonDocuments, ...commonImages, ...commonVideo])
  }
};

export function secureUpload(policyName: UploadPolicyName): RequestHandler {
  return async (req, _res, next) => {
    const file = req.file;
    if (!file) return next();

    const policy = uploadPolicies[policyName];
    const rejection = getUploadRejection(file, policy);
    if (!rejection) return next();

    await auditRejectedUpload(req, policyName, rejection);
    return next(new AppError(400, "UPLOAD_REJECTED", rejection));
  };
}

function getUploadRejection(file: Express.Multer.File, policy: UploadPolicy) {
  if (file.size > policy.maxBytes) {
    return `File exceeds the ${Math.round(policy.maxBytes / 1024 / 1024)}MB upload limit.`;
  }
  if (!policy.allowedMimeTypes.has(file.mimetype)) {
    return "File MIME type is not allowed.";
  }
  if (!matchesMagicBytes(file.buffer, file.mimetype, file.originalname)) {
    return "File content does not match the declared MIME type.";
  }
  return null;
}

function matchesMagicBytes(buffer: Buffer, mimeType: string, filename: string) {
  if (!buffer.length) return false;
  const hex = buffer.subarray(0, 16).toString("hex").toLowerCase();
  const ascii = buffer.subarray(0, 16).toString("ascii");
  const extension = filename.split(".").pop()?.toLowerCase();

  if (mimeType === "image/png") return hex.startsWith("89504e47");
  if (mimeType === "image/jpeg") return hex.startsWith("ffd8ff");
  if (mimeType === "image/gif") return ascii.startsWith("GIF8");
  if (mimeType === "image/webp") return ascii.startsWith("RIFF") && buffer.subarray(8, 12).toString("ascii") === "WEBP";
  if (mimeType === "application/pdf") return ascii.startsWith("%PDF");
  if (mimeType === "video/mp4" || mimeType === "video/quicktime") return buffer.subarray(4, 8).toString("ascii") === "ftyp";
  if (mimeType === "video/webm") return hex.startsWith("1a45dfa3");
  if (mimeType === "audio/wav" || mimeType === "audio/x-wav") {
    return ascii.startsWith("RIFF") && buffer.subarray(8, 12).toString("ascii") === "WAVE";
  }
  if (mimeType === "audio/mpeg" || mimeType === "audio/mp3") {
    return ascii.startsWith("ID3") || hex.startsWith("fffb") || hex.startsWith("fff3") || hex.startsWith("fff2");
  }
  if (mimeType.includes("officedocument") || ["doc", "xls"].includes(extension ?? "")) return hex.startsWith("504b0304");
  if (mimeType === "application/msword") return hex.startsWith("d0cf11e0");
  if (mimeType === "text/plain") return !buffer.includes(0);

  return false;
}

async function auditRejectedUpload(req: Parameters<RequestHandler>[0], policyName: UploadPolicyName, reason: string) {
  try {
    await prisma.auditLog.create({
      data: {
        actionType: "UPLOAD_REJECTED" as AuditActionType,
        userId: req.user?.id,
        targetEntity: "Upload",
        ipAddress: req.ip,
        userAgent: req.get("user-agent"),
        metadata: {
          policy: policyName,
          reason,
          filename: req.file?.originalname,
          mimeType: req.file?.mimetype,
          fileSize: req.file?.size
        }
      }
    });
  } catch {
    // Upload rejection should still be returned even if audit persistence fails.
  }
}
