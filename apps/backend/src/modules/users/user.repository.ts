import { prisma } from "../../database/prisma.js";

export class UserRepository {
  findAssignableUsers() {
    return prisma.user.findMany({
      where: {
        isActive: true,
        role: {
          code: {
            in: ["SHO", "INVESTIGATING_OFFICER", "CRIME_SCENE_OFFICER", "FORENSIC_OFFICER"]
          }
        }
      },
      include: { role: true },
      orderBy: { fullName: "asc" }
    });
  }
}
