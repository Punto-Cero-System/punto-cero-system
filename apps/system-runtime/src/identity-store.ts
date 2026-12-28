import * as crypto from "node:crypto";

export interface RuntimeUser {
  identityId: string;
  email: string;
  password: string;
  name: string;
  profileType: string;
  role: string;
}

export interface RuntimeSession {
  identityId: string;
  expiresAt: number;
}

const USERS: RuntimeUser[] = [
  {
    identityId: "usr-001",
    email: "admin@puntocerosystem.com",
    password: "demo2024",
    name: "Administrador Punto Cero",
    profileType: "admin",
    role: "admin_system",
  },
  {
    identityId: "usr-020",
    email: "abogado.demo@puntocerosystem.com",
    password: "LegalDemo123!",
    name: "Abogado Demo Legal",
    profileType: "legal",
    role: "lawyer",
  },
  {
    identityId: "usr-030",
    email: "doctor.demo@puntocerosystem.com",
    password: "MedicalDemo123!",
    name: "Doctor Demo Medical",
    profileType: "medical",
    role: "doctor",
  },
  {
    identityId: "usr-040",
    email: "empresa.demo@puntocerosystem.com",
    password: "BusinessDemo123!",
    name: "Empresa Demo Business",
    profileType: "business",
    role: "org_admin",
  },
];

const sessions = new Map<string, RuntimeSession>();

const SESSION_TTL_MS = 3_600_000;

export function findUserByEmail(email: string): RuntimeUser | undefined {
  return USERS.find((u) => u.email === email);
}

export function findUserById(identityId: string): RuntimeUser | undefined {
  return USERS.find((u) => u.identityId === identityId);
}

export function createSession(identityId: string): string {
  const token = `ses-${Date.now()}-${crypto.randomBytes(6).toString("hex")}`;
  sessions.set(token, { identityId, expiresAt: Date.now() + SESSION_TTL_MS });
  return token;
}

export function validateSession(token: string): string | null {
  const entry = sessions.get(token);
  if (!entry || entry.expiresAt < Date.now()) {
    sessions.delete(token);
    return null;
  }
  return entry.identityId;
}

export function destroySession(token: string): void {
  sessions.delete(token);
}
