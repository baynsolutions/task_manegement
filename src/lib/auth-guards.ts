import { auth } from "@/lib/auth";
import { dashboardPathForRole } from "@/lib/routes";
import type { RoleName } from "@/lib/domain";
import { redirect } from "next/navigation";

export async function requireSession() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  return session;
}

export async function requireRole(role: RoleName) {
  const session = await requireSession();
  if (session.user.role !== role) {
    redirect(dashboardPathForRole(session.user.role));
  }
  return session;
}
