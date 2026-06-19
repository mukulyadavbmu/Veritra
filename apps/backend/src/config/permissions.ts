export const permissions = {
  USERS_READ: "users:read",
  USERS_MANAGE: "users:manage",
  CASES_READ: "cases:read",
  CASES_MANAGE: "cases:manage",
  CASES_ASSIGN: "cases:assign",
  AUDIT_READ: "audit:read",
  TIMELINE_READ: "timeline:read",
  TIMELINE_WRITE: "timeline:write",
  INTELLIGENCE_READ: "intelligence:read"
} as const;

export type Permission = (typeof permissions)[keyof typeof permissions];
export type RoleCode =
  | "ADMIN"
  | "SHO"
  | "INVESTIGATING_OFFICER"
  | "CRIME_SCENE_OFFICER"
  | "FORENSIC_OFFICER"
  | "VICTIM_WITNESS";

export const rolePermissions = {
  ADMIN: Object.values(permissions),
  SHO: [
    permissions.USERS_READ,
    permissions.CASES_READ,
    permissions.CASES_MANAGE,
    permissions.CASES_ASSIGN,
    permissions.AUDIT_READ,
    permissions.TIMELINE_READ,
    permissions.TIMELINE_WRITE,
    permissions.INTELLIGENCE_READ
  ],
  INVESTIGATING_OFFICER: [
    permissions.CASES_READ,
    permissions.CASES_MANAGE,
    permissions.TIMELINE_READ,
    permissions.TIMELINE_WRITE,
    permissions.INTELLIGENCE_READ
  ],
  CRIME_SCENE_OFFICER: [
    permissions.CASES_READ,
    permissions.TIMELINE_READ,
    permissions.TIMELINE_WRITE
  ],
  FORENSIC_OFFICER: [
    permissions.CASES_READ,
    permissions.TIMELINE_READ,
    permissions.TIMELINE_WRITE
  ],
  VICTIM_WITNESS: [permissions.CASES_READ, permissions.TIMELINE_READ]
} satisfies Record<RoleCode, Permission[]>;
