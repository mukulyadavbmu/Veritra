import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { rolePermissions, type RoleCode } from "../src/config/permissions.js";

const prisma = new PrismaClient();

const roleNames: Record<RoleCode, string> = {
  ADMIN: "Administrator",
  SHO: "Station House Officer",
  INVESTIGATING_OFFICER: "Investigating Officer",
  CRIME_SCENE_OFFICER: "Crime Scene Officer",
  FORENSIC_OFFICER: "Forensic Officer",
  VICTIM_WITNESS: "Victim/Witness"
};

const users = [
  { email: "admin@veritra.local", fullName: "Admin User", role: "ADMIN", badgeNumber: "ADM-001" },
  { email: "sho@veritra.local", fullName: "SHO Anika Rao", role: "SHO", badgeNumber: "SHO-001" },
  { email: "io@veritra.local", fullName: "IO Kabir Mehta", role: "INVESTIGATING_OFFICER", badgeNumber: "IO-001" },
  { email: "cso@veritra.local", fullName: "CSO Meera Singh", role: "CRIME_SCENE_OFFICER", badgeNumber: "CSO-001" },
  { email: "forensic@veritra.local", fullName: "Dr. Rehan Ali", role: "FORENSIC_OFFICER", badgeNumber: "FOR-001" }
] satisfies Array<{ email: string; fullName: string; role: RoleCode; badgeNumber: string }>;

const checklistTemplates = ["Murder", "Theft", "Assault", "Missing Person", "Fraud"];

async function main() {
  for (const [code, name] of Object.entries(roleNames) as Array<[RoleCode, string]>) {
    await prisma.role.upsert({
      where: { code },
      create: {
        code,
        name,
        permissions: rolePermissions[code]
      },
      update: {
        name,
        permissions: rolePermissions[code]
      }
    });
  }

  const passwordHash = await bcrypt.hash("Password@123", 12);

  for (const user of users) {
    const role = await prisma.role.findUniqueOrThrow({ where: { code: user.role } });
    await prisma.user.upsert({
      where: { email: user.email },
      create: {
        email: user.email,
        fullName: user.fullName,
        badgeNumber: user.badgeNumber,
        passwordHash,
        roleId: role.id
      },
      update: {
        fullName: user.fullName,
        badgeNumber: user.badgeNumber,
        passwordHash,
        roleId: role.id,
        isActive: true
      }
    });
  }

  for (const crimeType of checklistTemplates) {
    await prisma.crimeSceneChecklist.upsert({
      where: { crimeType },
      create: { crimeType, title: `${crimeType} checklist` },
      update: { title: `${crimeType} checklist` }
    });
  }
}

main()
  .finally(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
