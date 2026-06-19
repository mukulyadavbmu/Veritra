import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { Prisma, PrismaClient, type Case, type Evidence, type User } from "@prisma/client";
import { rolePermissions, type RoleCode } from "../src/config/permissions.js";

const prisma = new PrismaClient();

const demoPassword = "Demo@12345";
const demoCaseIds = ["CASE-2026-900001", "CASE-2026-900002", "CASE-2026-900003"];

const roleNames: Record<RoleCode, string> = {
  ADMIN: "Administrator",
  SHO: "Station House Officer",
  INVESTIGATING_OFFICER: "Investigating Officer",
  CRIME_SCENE_OFFICER: "Crime Scene Officer",
  FORENSIC_OFFICER: "Forensic Officer",
  VICTIM_WITNESS: "Victim/Witness"
};

const demoUsers = [
  {
    email: "admin.demo@veritra.local",
    fullName: "Admin Devika Sharma",
    role: "ADMIN",
    badgeNumber: "DEMO-ADM-001",
    phone: "+91-98765-43001"
  },
  {
    email: "sho.demo@veritra.local",
    fullName: "SHO Arvind Menon",
    role: "SHO",
    badgeNumber: "DEMO-SHO-001",
    phone: "+91-98765-43002"
  },
  {
    email: "io.demo@veritra.local",
    fullName: "IO Kabir Mehta",
    role: "INVESTIGATING_OFFICER",
    badgeNumber: "DEMO-IO-001",
    phone: "+91-98765-43003"
  },
  {
    email: "cso.demo@veritra.local",
    fullName: "CSO Meera Singh",
    role: "CRIME_SCENE_OFFICER",
    badgeNumber: "DEMO-CSO-001",
    phone: "+91-98765-43004"
  }
] satisfies Array<{
  email: string;
  fullName: string;
  role: RoleCode;
  badgeNumber: string;
  phone: string;
}>;

type DemoUsers = Record<"admin" | "sho" | "io" | "cso", User>;

function daysFromNow(days: number) {
  const date = new Date("2026-06-18T09:00:00.000Z");
  date.setUTCDate(date.getUTCDate() + days);
  return date;
}

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function json(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

async function resetDemoCases() {
  const cases = await prisma.case.findMany({
    where: { caseId: { in: demoCaseIds } },
    select: { id: true }
  });
  const caseIds = cases.map((item) => item.id);
  if (caseIds.length === 0) {
    return;
  }

  const searches = await prisma.publicIntelligenceSearch.findMany({
    where: { caseId: { in: caseIds } },
    select: { id: true }
  });
  const searchIds = searches.map((item) => item.id);
  await prisma.publicIntelligenceReport.deleteMany({
    where: {
      OR: [{ caseId: { in: caseIds } }, { searchId: { in: searchIds } }]
    }
  });
  await prisma.publicIntelligenceResult.deleteMany({ where: { searchId: { in: searchIds } } });
  await prisma.publicIntelligenceSearch.deleteMany({ where: { id: { in: searchIds } } });

  const similarityIndexes = await prisma.caseSimilarityIndex.findMany({
    where: { caseId: { in: caseIds } },
    select: { id: true }
  });
  const similarityIndexIds = similarityIndexes.map((item) => item.id);
  await prisma.caseSimilarityResult.deleteMany({
    where: {
      OR: [{ sourceCaseId: { in: similarityIndexIds } }, { targetCaseId: { in: similarityIndexIds } }]
    }
  });
  await prisma.caseSimilarityIndex.deleteMany({ where: { id: { in: similarityIndexIds } } });
  await prisma.entityLink.deleteMany({ where: { caseId: { in: caseIds } } });
  await prisma.graphSnapshotCache.deleteMany({ where: { caseId: { in: caseIds } } });
  await prisma.investigationRecommendation.deleteMany({ where: { caseId: { in: caseIds } } });
  await prisma.case.deleteMany({ where: { id: { in: caseIds } } });
}

async function ensureRolesAndUsers(): Promise<DemoUsers> {
  for (const [code, name] of Object.entries(roleNames) as Array<[RoleCode, string]>) {
    await prisma.role.upsert({
      where: { code },
      create: { code, name, permissions: rolePermissions[code] },
      update: { name, permissions: rolePermissions[code] }
    });
  }

  const passwordHash = await bcrypt.hash(demoPassword, 12);
  const createdUsers: User[] = [];

  for (const user of demoUsers) {
    const role = await prisma.role.findUniqueOrThrow({ where: { code: user.role } });
    createdUsers.push(
      await prisma.user.upsert({
        where: { email: user.email },
        create: {
          email: user.email,
          fullName: user.fullName,
          badgeNumber: user.badgeNumber,
          phone: user.phone,
          passwordHash,
          roleId: role.id
        },
        update: {
          fullName: user.fullName,
          badgeNumber: user.badgeNumber,
          phone: user.phone,
          passwordHash,
          roleId: role.id,
          isActive: true
        }
      })
    );
  }

  await prisma.loginHistory.createMany({
    data: createdUsers.map((user) => ({
      userId: user.id,
      ipAddress: "127.0.0.1",
      userAgent: "Veritra demo seed",
      success: true,
      loginTime: daysFromNow(-1)
    }))
  });

  return {
    admin: createdUsers[0],
    sho: createdUsers[1],
    io: createdUsers[2],
    cso: createdUsers[3]
  };
}

async function createDemoCase(input: {
  caseId: string;
  title: string;
  description: string;
  status:
    | "EVIDENCE_COLLECTION_ONGOING"
    | "SUSPECT_IDENTIFIED"
    | "UNDER_INVESTIGATION"
    | "FIR_REGISTERED";
  priority: "HIGH" | "CRITICAL";
  crimeType: string;
  location: Prisma.InputJsonValue;
  complainantName: string;
  complainantPhone: string;
  complainantAddress: string;
  createdById: string;
}) {
  return prisma.case.create({
    data: {
      caseId: input.caseId,
      title: input.title,
      description: input.description,
      status: input.status,
      priority: input.priority,
      crimeType: input.crimeType,
      location: input.location,
      complainantName: input.complainantName,
      complainantPhone: input.complainantPhone,
      complainantAddress: input.complainantAddress,
      createdById: input.createdById,
      createdAt: daysFromNow(-10)
    }
  });
}

async function assignCase(caseRecord: Case, users: DemoUsers) {
  await prisma.caseAssignment.createMany({
    data: [
      { caseId: caseRecord.id, userId: users.sho.id, roleOnCase: "SHO_SUPERVISOR" },
      { caseId: caseRecord.id, userId: users.io.id, roleOnCase: "INVESTIGATING_OFFICER" },
      { caseId: caseRecord.id, userId: users.cso.id, roleOnCase: "CRIME_SCENE_OFFICER" }
    ]
  });
}

async function timeline(caseRecord: Case, actor: User, eventType: Parameters<typeof prisma.timelineEvent.create>[0]["data"]["eventType"], title: string, metadata?: Prisma.InputJsonValue) {
  await prisma.timelineEvent.create({
    data: {
      caseId: caseRecord.id,
      actorId: actor.id,
      eventType,
      title,
      description: title,
      metadata,
      occurredAt: daysFromNow(-8)
    }
  });
}

async function audit(caseRecord: Case, actor: User, actionType: Parameters<typeof prisma.auditLog.create>[0]["data"]["actionType"], targetEntity: string, targetId?: string, metadata?: Prisma.InputJsonValue) {
  await prisma.auditLog.create({
    data: {
      caseId: caseRecord.id,
      userId: actor.id,
      actionType,
      targetEntity,
      targetId,
      ipAddress: "127.0.0.1",
      userAgent: "Veritra demo seed",
      metadata
    }
  });
}

async function createEvidence(input: {
  caseRecord: Case;
  evidenceId: string;
  title: string;
  description: string;
  evidenceType: "PHYSICAL" | "DIGITAL" | "DOCUMENT" | "AUDIO" | "VIDEO" | "IMAGE" | "FORENSIC";
  status: "COLLECTED" | "STORED" | "UNDER_ANALYSIS" | "SENT_TO_LAB";
  officer: User;
  holder: User;
  filename: string;
  mimeType: string;
  metadata: Prisma.InputJsonValue;
  storageLocation: string;
}) {
  const evidence = await prisma.evidence.create({
    data: {
      caseId: input.caseRecord.id,
      evidenceId: input.evidenceId,
      title: input.title,
      description: input.description,
      evidenceType: input.evidenceType,
      status: input.status,
      collectionTime: daysFromNow(-7),
      collectionOfficerId: input.officer.id,
      currentHolderId: input.holder.id,
      gpsLocation: json(input.caseRecord.location ?? {}),
      storageLocation: input.storageLocation,
      qrCode: `VERITRA:QR:${input.evidenceId}`,
      barcode: `VERITRA-BARCODE-${input.evidenceId}`
    }
  });

  const file = await prisma.evidenceFile.create({
    data: {
      evidenceId: evidence.id,
      mimeType: input.mimeType,
      fileSize: 248000,
      originalFilename: input.filename,
      storagePath: `uploads/demo/${input.caseRecord.caseId}/${input.filename}`,
      uploadedById: input.officer.id,
      metadata: input.metadata
    }
  });

  await prisma.evidenceHash.create({
    data: {
      evidenceId: evidence.id,
      fileId: file.id,
      hashValue: sha256(`${input.evidenceId}:${input.filename}:veritra-demo`),
      integrityStatus: "VERIFIED",
      authenticityStatus: "ORIGINAL",
      metadata: { verifiedBy: "seed-demo", checkedAt: new Date().toISOString() },
      isDuplicate: false
    }
  });

  await timeline(input.caseRecord, input.officer, "EVIDENCE_CREATED", `Evidence ${input.evidenceId} created`, {
    evidenceId: input.evidenceId
  });
  await audit(input.caseRecord, input.officer, "EVIDENCE_CREATED", "evidence", evidence.id, {
    evidenceId: input.evidenceId
  });

  return { evidence, file };
}

async function seedPeople(case1: Case, case2: Case, case3: Case, users: DemoUsers) {
  const suspect1 = await prisma.suspect.create({
    data: {
      caseId: case1.id,
      fullName: "Rohit Bansal",
      alias: "Ricky",
      age: 29,
      gender: "Male",
      phone: "+91-98100-11991",
      address: "Sector 16, Noida",
      description: "Named by witness as speaking to a parking attendant before theft.",
      metadata: { riskLevel: "HIGH", vehicleTheftPattern: true }
    }
  });
  const suspect2 = await prisma.suspect.create({
    data: {
      caseId: case2.id,
      fullName: "Sahil Qureshi",
      alias: "SQ",
      age: 32,
      gender: "Male",
      phone: "+91-98100-11992",
      address: "Karol Bagh, New Delhi",
      description: "Known receiver of stolen vehicle parts.",
      metadata: { linkedSuspect: suspect1.fullName }
    }
  });
  await prisma.suspect.create({
    data: {
      caseId: case3.id,
      fullName: "Unknown caller",
      age: null,
      gender: "Unknown",
      description: "Unverified caller contacted family after missing report.",
      metadata: { verificationStatus: "UNDER_REVIEW" }
    }
  });

  await prisma.witness.createMany({
    data: [
      {
        caseId: case1.id,
        fullName: "Manoj Verma",
        phone: "+91-98111-24011",
        address: "Connaught Place, New Delhi",
        statement: "Saw two men near the vehicle shortly before it left the parking lot."
      },
      {
        caseId: case2.id,
        fullName: "Farah Khan",
        phone: "+91-98111-24012",
        address: "Karol Bagh, New Delhi",
        statement: "Reported a tow truck without official markings."
      },
      {
        caseId: case3.id,
        fullName: "Ananya Rao",
        phone: "+91-98111-24013",
        address: "MG Road Metro Station, Gurugram",
        statement: "Last saw Riya near gate 2 at 18:40."
      }
    ]
  });

  const victim1 = await prisma.victim.create({
    data: {
      caseId: case1.id,
      fullName: "Arjun Mehta",
      phone: "+91-98111-24001",
      address: "B-21, Defence Colony, New Delhi",
      impactNote: "Lost commercial vehicle used for daily delivery operations."
    }
  });
  await prisma.victim.create({
    data: {
      caseId: case2.id,
      fullName: "Neha Suri",
      phone: "+91-98111-24002",
      address: "17/4, Karol Bagh, New Delhi",
      impactNote: "Vehicle contained business inventory records."
    }
  });
  const victim3 = await prisma.victim.create({
    data: {
      caseId: case3.id,
      fullName: "Riya Malhotra",
      phone: "+91-98111-24003",
      address: "Sector 45, Gurugram",
      impactNote: "Minor reported missing by family."
    }
  });

  for (const [caseRecord, personId] of [
    [case1, suspect1.id],
    [case2, suspect2.id],
    [case3, victim3.id]
  ] as Array<[Case, string]>) {
    await timeline(caseRecord, users.io, "SUSPECT_ADDED", `Person record added for ${caseRecord.caseId}`, { personId });
    await audit(caseRecord, users.io, "SUSPECT_ADDED", "person", personId);
  }

  return { suspect1, suspect2, victim1, victim3 };
}

async function seedWorkspace(case1: Case, case2: Case, case3: Case, users: DemoUsers) {
  await prisma.caseNote.createMany({
    data: [
      {
        caseId: case1.id,
        authorId: users.io.id,
        title: "Vehicle movement pattern",
        body: "The vehicle appears to have exited toward Barakhamba Road within 12 minutes of theft."
      },
      {
        caseId: case2.id,
        authorId: users.io.id,
        title: "Linked theft indicators",
        body: "Modus operandi is similar to CASE-2026-900001: parking lot, evening hours, likely relay key device."
      },
      {
        caseId: case3.id,
        authorId: users.io.id,
        title: "Initial missing person triage",
        body: "Family and friend interviews complete. Station CCTV request sent."
      }
    ]
  });

  await prisma.task.createMany({
    data: [
      {
        caseId: case1.id,
        title: "Collect parking exit CCTV",
        description: "Request complete footage from 17:30 to 19:00.",
        status: "IN_PROGRESS",
        priority: "HIGH",
        createdById: users.io.id,
        assignedToId: users.cso.id,
        dueAt: daysFromNow(2)
      },
      {
        caseId: case2.id,
        title: "Interview tow operators",
        description: "Check private tow operators in Karol Bagh market area.",
        status: "TODO",
        priority: "HIGH",
        createdById: users.io.id,
        assignedToId: users.io.id,
        dueAt: daysFromNow(3)
      },
      {
        caseId: case3.id,
        title: "Verify reported sighting",
        description: "Follow up on metro station sighting lead.",
        status: "COMPLETED",
        priority: "CRITICAL",
        createdById: users.io.id,
        assignedToId: users.cso.id,
        dueAt: daysFromNow(-1),
        completedAt: daysFromNow(0)
      }
    ]
  });

  await Promise.all([
    timeline(case1, users.io, "NOTE_ADDED", "Investigation note added"),
    timeline(case1, users.io, "TASK_CREATED", "Task created: collect parking exit CCTV"),
    timeline(case2, users.io, "TASK_CREATED", "Task created: interview tow operators"),
    timeline(case3, users.cso, "TASK_COMPLETED", "Task completed: verify reported sighting")
  ]);
}

async function seedEvidence(case1: Case, case2: Case, case3: Case, users: DemoUsers) {
  const ev1 = await createEvidence({
    caseRecord: case1,
    evidenceId: "EV-900001",
    title: "Parking exit CCTV clip",
    description: "Video clip showing suspected stolen vehicle leaving Connaught Place parking.",
    evidenceType: "VIDEO",
    status: "UNDER_ANALYSIS",
    officer: users.cso,
    holder: users.io,
    filename: "case-900001-parking-exit.mp4",
    mimeType: "video/mp4",
    metadata: { durationSeconds: 142, width: 1920, height: 1080, extractedAt: "2026-06-18T09:00:00Z" },
    storageLocation: "Digital Vault / Vehicle Theft / 2026"
  });
  const ev2 = await createEvidence({
    caseRecord: case1,
    evidenceId: "EV-900002",
    title: "Broken ignition module",
    description: "Physical component recovered near exit ramp.",
    evidenceType: "PHYSICAL",
    status: "STORED",
    officer: users.cso,
    holder: users.io,
    filename: "case-900001-ignition-module.jpg",
    mimeType: "image/jpeg",
    metadata: { width: 3024, height: 4032, camera: "Demo Evidence Camera" },
    storageLocation: "Locker A-12"
  });
  const ev3 = await createEvidence({
    caseRecord: case2,
    evidenceId: "EV-900003",
    title: "Tow truck registry extract",
    description: "Document listing tow vehicle observed near crime scene.",
    evidenceType: "DOCUMENT",
    status: "STORED",
    officer: users.io,
    holder: users.io,
    filename: "case-900002-tow-registry.pdf",
    mimeType: "application/pdf",
    metadata: { pageCount: 3, issuer: "Transport Department Demo Registry" },
    storageLocation: "Digital Vault / Vehicle Theft / 2026"
  });
  const ev4 = await createEvidence({
    caseRecord: case3,
    evidenceId: "EV-900004",
    title: "Family-submitted recent photograph",
    description: "Latest photograph submitted by family for missing person bulletin.",
    evidenceType: "IMAGE",
    status: "STORED",
    officer: users.io,
    holder: users.io,
    filename: "case-900003-riya-photo.jpg",
    mimeType: "image/jpeg",
    metadata: { width: 1200, height: 1600, source: "Family upload" },
    storageLocation: "Digital Vault / Missing Persons / 2026"
  });
  const ev5 = await createEvidence({
    caseRecord: case3,
    evidenceId: "EV-900005",
    title: "Metro station witness voice note",
    description: "Voice note recorded from witness near MG Road metro station.",
    evidenceType: "AUDIO",
    status: "UNDER_ANALYSIS",
    officer: users.cso,
    holder: users.io,
    filename: "case-900003-witness-note.m4a",
    mimeType: "audio/mp4",
    metadata: { durationSeconds: 56, channelCount: 1 },
    storageLocation: "Digital Vault / Missing Persons / 2026"
  });

  await prisma.evidenceTransfer.create({
    data: {
      evidenceId: ev1.evidence.id,
      fromOfficerId: users.cso.id,
      toOfficerId: users.io.id,
      timestamp: daysFromNow(-6),
      reason: "Digital analysis by investigating officer",
      notes: "Transferred after initial upload and hash verification."
    }
  });
  await timeline(case1, users.cso, "EVIDENCE_TRANSFERRED", "Evidence EV-900001 transferred to IO");
  await audit(case1, users.cso, "EVIDENCE_TRANSFERRED", "evidence", ev1.evidence.id);

  return { ev1, ev2, ev3, ev4, ev5 };
}

async function seedFirAndAttachments(caseRecord: Case, firNumber: string, filedBy: string, station: string, fileId: string, user: User) {
  await prisma.firRecord.create({
    data: {
      caseId: caseRecord.id,
      firNumber,
      firDate: daysFromNow(-9),
      filedBy,
      station,
      documentFileId: fileId
    }
  });

  await prisma.caseAttachment.create({
    data: {
      caseId: caseRecord.id,
      title: `${firNumber} FIR document`,
      attachmentType: "PDF",
      documentFileId: fileId,
      uploadedById: user.id
    }
  });

  await timeline(caseRecord, user, "FIR_REGISTERED", `${firNumber} registered`, { firNumber });
  await audit(caseRecord, user, "FIR_CREATED", "fir_records", firNumber, { firNumber });
}

async function seedCrimeScene(case1: Case, case2: Case, case3: Case, users: DemoUsers, evidence: Record<string, { evidence: Evidence }>) {
  const sessions = [
    {
      caseRecord: case1,
      crimeType: "Theft",
      notes: "Parking entry and exit points photographed. CCTV device ID recorded.",
      checklist: ["Inspect entry point", "Photograph damage", "Collect tool marks", "Identify witnesses", "Check CCTV"],
      photoEvidenceId: evidence.ev2.evidence.id
    },
    {
      caseRecord: case2,
      crimeType: "Theft",
      notes: "Market lane inspection complete. Tow truck route reconstructed.",
      checklist: ["Inspect entry point", "Photograph damage", "Collect tool marks", "Identify witnesses", "Check CCTV"],
      photoEvidenceId: evidence.ev3.evidence.id
    },
    {
      caseRecord: case3,
      crimeType: "Missing Person",
      notes: "Last known area inspected and family statement collected.",
      checklist: ["Record last seen location", "Interview family", "Identify witnesses", "Check CCTV", "Collect recent photo"],
      photoEvidenceId: evidence.ev4.evidence.id,
      voiceEvidenceId: evidence.ev5.evidence.id
    }
  ];

  for (const item of sessions) {
    const session = await prisma.crimeSceneSession.create({
      data: {
        caseId: item.caseRecord.id,
        officerId: users.cso.id,
        crimeType: item.crimeType,
        startedAt: daysFromNow(-7),
        completedAt: daysFromNow(-7),
        gpsLocation: json(item.caseRecord.location ?? {}),
        notes: item.notes,
        status: "COMPLETED"
      }
    });

    await prisma.crimeSceneChecklistItem.createMany({
      data: item.checklist.map((label, index) => ({
        sessionId: session.id,
        label,
        sortOrder: index + 1,
        isCompleted: true,
        completedAt: daysFromNow(-7)
      }))
    });

    await prisma.crimeScenePhoto.create({
      data: {
        sessionId: session.id,
        caseId: item.caseRecord.id,
        officerId: users.cso.id,
        filename: `${item.caseRecord.caseId.toLowerCase()}-scene-photo.jpg`,
        storagePath: `uploads/demo/${item.caseRecord.caseId}/scene-photo.jpg`,
        mimeType: "image/jpeg",
        fileSize: 180000,
        timestamp: daysFromNow(-7),
        gpsLocation: json(item.caseRecord.location ?? {}),
        notes: "Demo crime scene photo linked to evidence record.",
        evidenceId: item.photoEvidenceId
      }
    });

    if (item.voiceEvidenceId) {
      await prisma.crimeSceneVoiceNote.create({
        data: {
          sessionId: session.id,
          caseId: item.caseRecord.id,
          officerId: users.cso.id,
          filename: `${item.caseRecord.caseId.toLowerCase()}-voice-note.m4a`,
          storagePath: `uploads/demo/${item.caseRecord.caseId}/voice-note.m4a`,
          mimeType: "audio/mp4",
          fileSize: 96000,
          duration: 56,
          timestamp: daysFromNow(-7),
          notes: "Witness voice note recorded at scene.",
          evidenceId: item.voiceEvidenceId
        }
      });
      await timeline(item.caseRecord, users.cso, "VOICE_NOTE_RECORDED", "Crime scene voice note recorded");
    }

    await timeline(item.caseRecord, users.cso, "CRIME_SCENE_STARTED", "Crime scene session started");
    await timeline(item.caseRecord, users.cso, "PHOTO_CAPTURED", "Crime scene photo captured");
    await timeline(item.caseRecord, users.cso, "CHECKLIST_COMPLETED", "Crime scene checklist completed");
    await timeline(item.caseRecord, users.cso, "CRIME_SCENE_COMPLETED", "Crime scene session completed");
    await audit(item.caseRecord, users.cso, "CRIME_SCENE_COMPLETED", "crime_scene_sessions", session.id);
  }
}

async function seedReports(case1: Case, case2: Case, case3: Case, users: DemoUsers) {
  const reports = [
    { caseRecord: case1, type: "CASE_SUMMARY", title: "Vehicle theft case summary" },
    { caseRecord: case1, type: "EVIDENCE_REPORT", title: "Vehicle theft evidence report" },
    { caseRecord: case2, type: "INVESTIGATION_REPORT", title: "Linked vehicle theft investigation report" },
    { caseRecord: case3, type: "CASE_SUMMARY", title: "Missing person case summary" },
    { caseRecord: case3, type: "COURT_SUBMISSION_PACKAGE", title: "Missing person court preparation package" }
  ] as const;

  for (const item of reports) {
    const report = await prisma.report.create({
      data: {
        caseId: item.caseRecord.id,
        reportType: item.type,
        generatedBy: users.io.id,
        generatedAt: daysFromNow(-2),
        status: "EXPORTED",
        contentJson: {
          title: item.title,
          caseId: item.caseRecord.caseId,
          generatedFor: "Veritra demo",
          sections: ["caseInformation", "timeline", "evidence", "officerActions"]
        },
        version: 1
      }
    });
    await prisma.reportExport.createMany({
      data: [
        {
          reportId: report.id,
          format: "PDF",
          storagePath: `reports/demo/${item.caseRecord.caseId}/${item.type.toLowerCase()}.pdf`,
          exportedBy: users.io.id
        },
        {
          reportId: report.id,
          format: "JSON",
          storagePath: `reports/demo/${item.caseRecord.caseId}/${item.type.toLowerCase()}.json`,
          exportedBy: users.io.id
        }
      ]
    });
    await timeline(item.caseRecord, users.io, item.type === "COURT_SUBMISSION_PACKAGE" ? "COURT_PACKAGE_GENERATED" : "REPORT_GENERATED", `${item.type} generated`);
    await audit(item.caseRecord, users.io, item.type === "COURT_SUBMISSION_PACKAGE" ? "COURT_PACKAGE_GENERATED" : "REPORT_GENERATED", "reports", report.id);
  }
}

async function seedMissingPerson(case3: Case, users: DemoUsers, photoFileId: string) {
  const missingPerson = await prisma.missingPerson.create({
    data: {
      caseId: case3.id,
      fullName: "Riya Malhotra",
      age: 17,
      gender: "Female",
      photoUrl: "uploads/demo/CASE-2026-900003/case-900003-riya-photo.jpg",
      lastKnownLocation: {
        address: "MG Road Metro Station, Gate 2",
        city: "Gurugram",
        state: "Haryana",
        latitude: 28.4798,
        longitude: 77.0805
      },
      lastSeenAt: daysFromNow(-5),
      physicalDescription: "Approx. 5 ft 4 in, black hair, wearing glasses.",
      clothingDescription: "Blue denim jacket, white sneakers, black backpack.",
      status: "MISSING",
      createdById: users.io.id
    }
  });

  await prisma.missingPersonLead.createMany({
    data: [
      {
        missingPersonId: missingPerson.id,
        submittedBy: "Family portal user",
        source: "Victim/Witness Portal",
        description: "Friend reported Riya had planned to visit a stationery shop near the metro.",
        confidence: 72,
        status: "UNDER_REVIEW",
        evidenceFileId: photoFileId
      },
      {
        missingPersonId: missingPerson.id,
        submittedBy: "IO Kabir Mehta",
        source: "Officer follow-up",
        description: "Auto-rickshaw driver recalled a passenger matching description.",
        confidence: 61,
        status: "NEW"
      }
    ]
  });

  await prisma.missingPersonSighting.createMany({
    data: [
      {
        missingPersonId: missingPerson.id,
        latitude: 28.481,
        longitude: 77.0831,
        locationDescription: "MG Road Metro Station exit lane",
        sightedAt: daysFromNow(-5),
        reportedBy: "Ananya Rao",
        notes: "Reported by classmate."
      },
      {
        missingPersonId: missingPerson.id,
        latitude: 28.4708,
        longitude: 77.089,
        locationDescription: "IFFCO Chowk bus stop",
        sightedAt: daysFromNow(-4),
        reportedBy: "Public lead",
        notes: "Unverified lead awaiting officer review."
      }
    ]
  });

  await timeline(case3, users.io, "MISSING_PERSON_REGISTERED", "Missing person record registered");
  await timeline(case3, users.io, "LEAD_SUBMITTED", "Missing person lead submitted");
  await timeline(case3, users.io, "SIGHTING_REPORTED", "Missing person sighting reported");
  await audit(case3, users.io, "MISSING_PERSON_REGISTERED", "missing_persons", missingPerson.id);

  return missingPerson;
}

async function seedPortal(case3: Case, users: DemoUsers, victimId: string, uploadedFileId: string) {
  const portalUser = await prisma.portalUser.create({
    data: {
      caseId: case3.id,
      linkedVictimId: victimId,
      email: "family.demo@veritra.local",
      phone: "+91-98765-43010",
      status: "ACTIVE"
    }
  });

  await prisma.portalAccessToken.create({
    data: {
      portalUserId: portalUser.id,
      token: "PORTAL-DEMO-RIYA-2026-ACCESS",
      expiresAt: daysFromNow(30)
    }
  });

  await prisma.appointment.create({
    data: {
      caseId: case3.id,
      participantId: portalUser.id,
      type: "FOLLOW_UP",
      scheduledAt: daysFromNow(4),
      location: "Cyber City Police Station, Family Liaison Desk",
      status: "SCHEDULED",
      notes: "Family status update and document review.",
      createdById: users.io.id
    }
  });

  await prisma.notification.createMany({
    data: [
      {
        portalUserId: portalUser.id,
        title: "Investigation update",
        message: "Investigation started. Search coordination and witness verification are ongoing.",
        type: "CASE_STATUS"
      },
      {
        portalUserId: portalUser.id,
        title: "Appointment scheduled",
        message: "Follow-up appointment has been scheduled at Cyber City Police Station.",
        type: "APPOINTMENT"
      }
    ]
  });

  await prisma.documentRequest.create({
    data: {
      caseId: case3.id,
      requestedFrom: portalUser.id,
      title: "Recent photograph and school ID",
      description: "Upload a clear recent photograph and any available school identity document.",
      status: "UPLOADED",
      uploadedFileId
    }
  });

  await timeline(case3, users.io, "PORTAL_ACCESS_GRANTED", "Victim portal access granted");
  await timeline(case3, users.io, "DOCUMENT_REQUESTED", "Document requested from family");
  await timeline(case3, users.io, "DOCUMENT_UPLOADED", "Requested document uploaded");
  await timeline(case3, users.io, "APPOINTMENT_CREATED", "Family appointment created");
  await timeline(case3, users.io, "NOTICE_SENT", "Portal notice sent");
  await audit(case3, users.io, "PORTAL_ACCESS_GRANTED", "portal_users", portalUser.id);

  return portalUser;
}

async function seedIntelligence(case1: Case, case2: Case, case3: Case, users: DemoUsers, sourceIds: { suspect1Id: string; suspect2Id: string; missingPersonId: string; evidenceId: string }) {
  const index1 = await prisma.caseSimilarityIndex.create({
    data: {
      caseId: case1.id,
      crimeType: "Vehicle Theft",
      keywords: ["vehicle theft", "parking lot", "relay key", "connaught place", "tow route"],
      locationCity: "New Delhi",
      locationState: "Delhi",
      evidenceTypes: ["VIDEO", "PHYSICAL"],
      suspectNames: ["Rohit Bansal"],
      suspectPhones: ["+91-98100-11991"],
      caseDate: daysFromNow(-10),
      rawData: { vehicleNumber: "DL8CAY4921", method: "relay-key" }
    }
  });
  const index2 = await prisma.caseSimilarityIndex.create({
    data: {
      caseId: case2.id,
      crimeType: "Vehicle Theft",
      keywords: ["vehicle theft", "parking lot", "tow truck", "karol bagh", "relay key"],
      locationCity: "New Delhi",
      locationState: "Delhi",
      evidenceTypes: ["DOCUMENT", "VIDEO"],
      suspectNames: ["Sahil Qureshi"],
      suspectPhones: ["+91-98100-11992"],
      caseDate: daysFromNow(-8),
      rawData: { vehicleNumber: "DL3CBA1187", method: "unauthorized-tow" }
    }
  });

  await prisma.caseSimilarityResult.createMany({
    data: [
      {
        sourceCaseId: index1.id,
        targetCaseId: index2.id,
        similarityScore: 0.87,
        factors: { sharedCrimeType: true, proximityKm: 5.4, overlappingKeywords: ["vehicle theft", "parking lot", "relay key"] }
      },
      {
        sourceCaseId: index2.id,
        targetCaseId: index1.id,
        similarityScore: 0.87,
        factors: { sharedCrimeType: true, proximityKm: 5.4, overlappingKeywords: ["vehicle theft", "parking lot", "relay key"] }
      }
    ]
  });

  const entities = await Promise.all([
    prisma.intelligenceEntity.upsert({
      where: { entityType_value: { entityType: "VEHICLE", value: "DL8CAY4921" } },
      create: { entityType: "VEHICLE", value: "DL8CAY4921", label: "Stolen vehicle from Case 1", confidenceScore: 0.95 },
      update: { label: "Stolen vehicle from Case 1", confidenceScore: 0.95 }
    }),
    prisma.intelligenceEntity.upsert({
      where: { entityType_value: { entityType: "PERSON", value: "Rohit Bansal" } },
      create: { entityType: "PERSON", value: "Rohit Bansal", label: "Vehicle theft suspect", confidenceScore: 0.82 },
      update: { label: "Vehicle theft suspect", confidenceScore: 0.82 }
    }),
    prisma.intelligenceEntity.upsert({
      where: { entityType_value: { entityType: "PERSON", value: "Riya Malhotra" } },
      create: { entityType: "PERSON", value: "Riya Malhotra", label: "Missing person", confidenceScore: 1 },
      update: { label: "Missing person", confidenceScore: 1 }
    })
  ]);

  await prisma.entityLink.createMany({
    data: [
      {
        entityId: entities[0].id,
        caseId: case1.id,
        linkReason: "Vehicle number on FIR",
        edgeType: "MENTIONED_IN",
        sourceTable: "evidence",
        sourceId: sourceIds.evidenceId
      },
      {
        entityId: entities[1].id,
        caseId: case1.id,
        linkReason: "Suspect record",
        edgeType: "SUSPECT_IN",
        sourceTable: "suspects",
        sourceId: sourceIds.suspect1Id
      },
      {
        entityId: entities[1].id,
        caseId: case2.id,
        linkReason: "Public intelligence approved alias connection",
        edgeType: "LINKED_TO",
        sourceTable: "suspects",
        sourceId: sourceIds.suspect2Id
      },
      {
        entityId: entities[2].id,
        caseId: case3.id,
        linkReason: "Missing person registration",
        edgeType: "SUBJECT_OF",
        sourceTable: "missing_persons",
        sourceId: sourceIds.missingPersonId
      }
    ]
  });

  await prisma.graphSnapshotCache.createMany({
    data: [
      {
        caseId: case1.id,
        nodesJson: [{ id: entities[0].id, label: "DL8CAY4921" }, { id: entities[1].id, label: "Rohit Bansal" }],
        edgesJson: [{ from: entities[1].id, to: entities[0].id, label: "suspected vehicle theft ring" }],
        nodeCount: 2,
        edgeCount: 1,
        expiresAt: daysFromNow(7)
      },
      {
        caseId: case3.id,
        nodesJson: [{ id: entities[2].id, label: "Riya Malhotra" }],
        edgesJson: [],
        nodeCount: 1,
        edgeCount: 0,
        expiresAt: daysFromNow(7)
      }
    ]
  });

  await prisma.investigationRecommendation.create({
    data: {
      caseId: case1.id,
      title: "Compare tow-route evidence with linked theft",
      description: "CASE-2026-900002 has high similarity and a tow-truck registry document.",
      category: "SIMILAR_CASE",
      priority: "HIGH",
      metadata: { linkedCaseId: case2.caseId, similarityScore: 0.87 }
    }
  });

  const publicSearch = await prisma.publicIntelligenceSearch.create({
    data: {
      caseId: case1.id,
      searchedById: users.io.id,
      name: "Rohit Bansal",
      phoneNumber: "+91-98100-11991",
      username: "ricky_auto_parts",
      vehicleNumber: "DL8CAY4921",
      alias: "Ricky",
      location: "Delhi NCR"
    }
  });

  const publicResult = await prisma.publicIntelligenceResult.create({
    data: {
      searchId: publicSearch.id,
      sourceName: "Demo Public Vehicle Auction Notice",
      sourceUrl: "https://example.org/demo/public-vehicle-auction-notice",
      sourceType: "PUBLIC_DOCUMENT",
      confidenceScore: 0.78,
      title: "Vehicle parts auction notice mentions Ricky Auto Parts",
      summary: "Publicly available notice references a business alias overlapping with suspect metadata.",
      extractedEntities: { aliases: ["Ricky", "Ricky Auto Parts"], locations: ["Karol Bagh", "Noida"] },
      matchConfidence: 0.8,
      matchReasons: ["Alias match", "Phone suffix match", "Linked vehicle-theft location"],
      conflictingSignals: ["No direct legal finding in source"],
      reviewStatus: "APPROVED",
      reviewedById: users.sho.id,
      reviewedAt: daysFromNow(-1),
      reviewNotes: "Approved for investigative enrichment only."
    }
  });

  await prisma.publicIntelligenceReport.create({
    data: {
      caseId: case1.id,
      searchId: publicSearch.id,
      generatedById: users.io.id,
      generatedAt: daysFromNow(-1),
      status: "ATTACHED_TO_CASE",
      personSummary: { name: "Rohit Bansal", alias: "Ricky", context: "Vehicle theft suspect enrichment" },
      knownAliases: ["Ricky", "Ricky Auto Parts"],
      connectedEntities: [{ type: "VEHICLE", value: "DL8CAY4921" }, { type: "CASE", value: case2.caseId }],
      relatedCases: [{ caseId: case2.caseId, reason: "High similarity score and shared theft pattern" }],
      publicMentions: [{ title: publicResult.title, sourceUrl: publicResult.sourceUrl }],
      confidenceNotes: ["Approved result only", "No autonomous crawling performed", "Manual officer review required"],
      riskLevel: "HIGH",
      riskFactors: ["Multiple aliases", "Multiple linked cases", "Multiple public references"],
      sourcesUsed: [{ sourceName: publicResult.sourceName, sourceUrl: publicResult.sourceUrl }],
      confidenceScores: { overall: 0.78, entityResolution: 0.8 },
      officerReviewStatus: "ATTACHED_TO_CASE",
      attachedAt: daysFromNow(0)
    }
  });

  await prisma.entityLink.create({
    data: {
      entityId: entities[1].id,
      caseId: case1.id,
      linkReason: "Approved public intelligence report",
      edgeType: "PUBLIC_REFERENCE",
      sourceTable: "public_intelligence_results",
      sourceId: publicResult.id
    }
  });

  await timeline(case1, users.io, "PUBLIC_INTELLIGENCE_SEARCHED", "Public intelligence search completed");
  await timeline(case1, users.sho, "PUBLIC_INTELLIGENCE_REVIEWED", "Public intelligence result reviewed");
  await timeline(case1, users.io, "PUBLIC_INTELLIGENCE_REPORT_GENERATED", "Public intelligence report generated");
  await timeline(case1, users.io, "SIMILAR_CASES_GENERATED", "Similar case suggestion generated");
  await timeline(case1, users.io, "ENTITY_LINK_CREATED", "Intelligence entity links created");
  await audit(case1, users.io, "PUBLIC_INTELLIGENCE_SEARCHED", "public_intelligence_searches", publicSearch.id);
  await audit(case1, users.sho, "PUBLIC_INTELLIGENCE_REVIEWED", "public_intelligence_results", publicResult.id);
}

async function seedAnalytics(users: DemoUsers) {
  await prisma.analyticsSnapshot.createMany({
    data: [
      {
        area: "OVERVIEW",
        metrics: {
          activeCases: 3,
          closedCases: 0,
          pendingCases: 0,
          evidenceCount: 5,
          taskAnalytics: { pendingTasks: 2, overdueTasks: 0, completedTasks: 1 },
          missingPersonsCount: 1,
          locatedMissingPersons: 0,
          openMissingPersons: 1,
          reportCount: 5,
          officerCount: 4,
          intelligence: {
            entities: 3,
            links: 5,
            similarityResults: 2,
            recommendations: 1,
            missingPersons: 1,
            locatedMissingPersons: 0,
            openMissingPersons: 1,
            leads: 2
          }
        }
      },
      {
        area: "CASES",
        metrics: {
          activeCases: 3,
          closedCases: 0,
          pendingCases: 0,
          averageClosureTimeDays: 0,
          casesByCrimeType: [
            { name: "Vehicle Theft", value: 2 },
            { name: "Missing Person", value: 1 }
          ],
          casesByPriority: [
            { name: "HIGH", value: 2 },
            { name: "CRITICAL", value: 1 }
          ],
          taskAnalytics: { pendingTasks: 2, overdueTasks: 0, completedTasks: 1 }
        }
      },
      {
        area: "OFFICERS",
        metrics: {
          officers: [
            {
              id: users.io.id,
              name: users.io.fullName,
              role: "Investigating Officer",
              casesAssigned: 3,
              casesClosed: 0,
              tasksCompleted: 0,
              pendingTasks: 1,
              overdueTasks: 0,
              evidenceAdded: 2,
              evidenceReviews: 0,
              timelineActivityCount: 30
            },
            {
              id: users.cso.id,
              name: users.cso.fullName,
              role: "Crime Scene Officer",
              casesAssigned: 3,
              casesClosed: 0,
              tasksCompleted: 1,
              pendingTasks: 1,
              overdueTasks: 0,
              evidenceAdded: 3,
              evidenceReviews: 0,
              timelineActivityCount: 12
            }
          ],
          workload: [
            { officerId: users.io.id, name: users.io.fullName, casesPerOfficer: 3, tasksPerOfficer: 2, evidenceReviewsPerOfficer: 0 },
            { officerId: users.cso.id, name: users.cso.fullName, casesPerOfficer: 3, tasksPerOfficer: 1, evidenceReviewsPerOfficer: 0 }
          ]
        }
      },
      {
        area: "INVESTIGATIONS",
        metrics: {
          averageEvidencePerCase: 1.67,
          similarCaseDensity: 0.67,
          linkedEntityCounts: 4,
          leadsPerCase: 0.67,
          reportGenerationCounts: [
            { name: "CASE_SUMMARY", value: 2 },
            { name: "EVIDENCE_REPORT", value: 1 },
            { name: "INVESTIGATION_REPORT", value: 1 },
            { name: "COURT_SUBMISSION_PACKAGE", value: 1 }
          ],
          intelligenceStatistics: {
            entities: 3,
            links: 5,
            similarityResults: 2,
            recommendations: 1,
            missingPersons: 1,
            locatedMissingPersons: 0,
            openMissingPersons: 1,
            leads: 2
          }
        }
      },
      {
        area: "CRIME",
        metrics: {
          crimeTypeDistribution: [
            { name: "Vehicle Theft", value: 2 },
            { name: "Missing Person", value: 1 }
          ],
          monthlyCrimeTrends: [{ name: "2026-06", value: 3 }],
          geographicDistribution: [
            { name: "New Delhi, Delhi", value: 2 },
            { name: "Gurugram, Haryana", value: 1 }
          ],
          priorityDistribution: [
            { name: "HIGH", value: 2 },
            { name: "CRITICAL", value: 1 }
          ]
        }
      }
    ]
  });

  await prisma.analyticsJob.create({
    data: {
      area: "OVERVIEW",
      status: "COMPLETED",
      startedAt: daysFromNow(0),
      completedAt: daysFromNow(0),
      metadata: { source: "seed-demo", dataset: "Veritra demo" }
    }
  });
}

async function main() {
  await resetDemoCases();
  const users = await ensureRolesAndUsers();

  await prisma.caseSequence.upsert({
    where: { year: 2026 },
    create: { year: 2026, lastValue: 900003 },
    update: { lastValue: 900003 }
  });
  await prisma.evidenceSequence.upsert({
    where: { id: 1 },
    create: { id: 1, lastValue: 900005 },
    update: { lastValue: 900005 }
  });
  await prisma.firSequence.upsert({
    where: { year: 2026 },
    create: { year: 2026, lastValue: 900003 },
    update: { lastValue: 900003 }
  });

  const case1 = await createDemoCase({
    caseId: "CASE-2026-900001",
    title: "Vehicle theft at Connaught Place parking",
    description: "White Maruti Swift reported stolen from public parking near Connaught Place block F.",
    status: "EVIDENCE_COLLECTION_ONGOING",
    priority: "HIGH",
    crimeType: "Vehicle Theft",
    location: { address: "Connaught Place F Block Parking", city: "New Delhi", state: "Delhi", latitude: 28.6315, longitude: 77.2167 },
    complainantName: "Arjun Mehta",
    complainantPhone: "+91-98111-24001",
    complainantAddress: "B-21, Defence Colony, New Delhi",
    createdById: users.io.id
  });
  const case2 = await createDemoCase({
    caseId: "CASE-2026-900002",
    title: "Vehicle theft near Karol Bagh market",
    description: "Grey Hyundai i20 missing after suspected unauthorized tow near market lane.",
    status: "SUSPECT_IDENTIFIED",
    priority: "HIGH",
    crimeType: "Vehicle Theft",
    location: { address: "Ajmal Khan Road, Karol Bagh", city: "New Delhi", state: "Delhi", latitude: 28.6518, longitude: 77.1909 },
    complainantName: "Neha Suri",
    complainantPhone: "+91-98111-24002",
    complainantAddress: "17/4, Karol Bagh, New Delhi",
    createdById: users.io.id
  });
  const case3 = await createDemoCase({
    caseId: "CASE-2026-900003",
    title: "Missing person report for Riya Malhotra",
    description: "Minor last seen near MG Road Metro Station after school commute.",
    status: "UNDER_INVESTIGATION",
    priority: "CRITICAL",
    crimeType: "Missing Person",
    location: { address: "MG Road Metro Station Gate 2", city: "Gurugram", state: "Haryana", latitude: 28.4798, longitude: 77.0805 },
    complainantName: "Sunita Malhotra",
    complainantPhone: "+91-98111-24003",
    complainantAddress: "Sector 45, Gurugram",
    createdById: users.io.id
  });

  for (const caseRecord of [case1, case2, case3]) {
    await assignCase(caseRecord, users);
    await timeline(caseRecord, users.io, "CASE_CREATED", `${caseRecord.caseId} created`);
    await timeline(caseRecord, users.sho, "OFFICER_ASSIGNED", "Demo officers assigned to case");
    await audit(caseRecord, users.io, "CASE_CREATED", "cases", caseRecord.id);
    await audit(caseRecord, users.sho, "OFFICER_ASSIGNED", "case_assignments", caseRecord.id);
  }

  const people = await seedPeople(case1, case2, case3, users);
  await seedWorkspace(case1, case2, case3, users);
  const evidence = await seedEvidence(case1, case2, case3, users);
  await seedFirAndAttachments(case1, "FIR-2026-900001", "Arjun Mehta", "Connaught Place Police Station", evidence.ev1.file.id, users.io);
  await seedFirAndAttachments(case2, "FIR-2026-900002", "Neha Suri", "Karol Bagh Police Station", evidence.ev3.file.id, users.io);
  await seedFirAndAttachments(case3, "FIR-2026-900003", "Sunita Malhotra", "Cyber City Police Station", evidence.ev4.file.id, users.io);
  await seedCrimeScene(case1, case2, case3, users, evidence);
  await seedReports(case1, case2, case3, users);
  const missingPerson = await seedMissingPerson(case3, users, evidence.ev4.file.id);
  await seedPortal(case3, users, people.victim3.id, evidence.ev4.file.id);
  await seedIntelligence(case1, case2, case3, users, {
    suspect1Id: people.suspect1.id,
    suspect2Id: people.suspect2.id,
    missingPersonId: missingPerson.id,
    evidenceId: evidence.ev1.evidence.id
  });
  await seedAnalytics(users);

  console.log("Veritra demo dataset seeded.");
  console.log(`Demo password: ${demoPassword}`);
  console.log(`Cases: ${demoCaseIds.join(", ")}`);
  console.log("Portal token: PORTAL-DEMO-RIYA-2026-ACCESS");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
