import { auth } from "@/lib/auth";
import { dashboardPathForRole } from "@/lib/routes";
import { redirect } from "next/navigation";

/** Role-aware entry after login. */
export default async function DashboardIndexPage() {
  const session = await auth();
  if (!session?.user?.role) {
    redirect("/login");
  }
  redirect(dashboardPathForRole(session.user.role));
}
