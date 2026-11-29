import type { UserRole } from "@/types/auth.type";

const CANONICAL: Record<string, UserRole> = {
  admin: "ADMIN",
  supervisor: "SUPERVISOR",
  agent: "AGENT",
  staff: "STAFF",
  customer: "CUSTOMER",
};

export function normalizeRole(raw?: string | null): UserRole {
  if (!raw) return "CUSTOMER";
  return CANONICAL[raw.toLowerCase()] ?? "CUSTOMER";
}

export function hasRole(
  userRole: string | null | undefined,
  allowed: string[],
): boolean {
  const n = normalizeRole(userRole);
  return allowed.map((r) => normalizeRole(r)).includes(n);
}