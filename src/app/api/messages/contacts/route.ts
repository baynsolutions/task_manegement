import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getContacts } from "@/lib/queries/messages";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id || !session.user.role) {
    return NextResponse.json({ contacts: [] }, { status: 401 });
  }
  const actor = {
    id: session.user.id,
    role: session.user.role,
    branchId: session.user.branchId ?? null,
  };
  // Unread totals are already per-contact — no second COUNT(*) query.
  const contacts = await getContacts(actor);
  return NextResponse.json({ contacts });
}
