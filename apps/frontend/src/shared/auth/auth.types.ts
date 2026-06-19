export type RoleCode =
  | "ADMIN"
  | "SHO"
  | "INVESTIGATING_OFFICER"
  | "CRIME_SCENE_OFFICER"
  | "FORENSIC_OFFICER"
  | "VICTIM_WITNESS";

export type AuthUser = {
  id: string;
  email: string;
  role: RoleCode;
  permissions: string[];
};

export type AuthState = {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
};
