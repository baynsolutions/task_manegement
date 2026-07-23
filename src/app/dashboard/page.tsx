import { auth } from "@/lib/auth";
import { dashboardPathForRole, isRoleName } from "@/lib/routes";
import { redirect } from "next/navigation";

/** Role-aware entry after login. */
export default async function DashboardIndexPage() {
  const session = await auth();
  if (!isRoleName(session?.user?.role)) {
    redirect("/login");
  }
  redirect(dashboardPathForRole(session.user.role));
}
