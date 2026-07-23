import type { RoleName } from "@/lib/domain";

export const DASHBOARD_PATHS: Record<RoleName, string> = {
  SUPER_ADMIN: "/dashboard/super-admin",
  ADMIN: "/dashboard/admin",
  EMPLOYEE: "/dashboard/employee",
};

export function isRoleName(value: unknown): value is RoleName {
  return (
    value === "SUPER_ADMIN" || value === "ADMIN" || value === "EMPLOYEE"
  );
}

export function dashboardPathForRole(role: RoleName): string {
  return DASHBOARD_PATHS[role] ?? "/login";
}

export function roleFromDashboardPath(pathname: string): RoleName | null {
  if (pathname === "/dashboard" || pathname === "/dashboard/") return null;
  if (pathname.startsWith("/dashboard/super-admin")) return "SUPER_ADMIN";
  if (pathname.startsWith("/dashboard/admin")) return "ADMIN";
  if (pathname.startsWith("/dashboard/employee")) return "EMPLOYEE";
  return null;
}
