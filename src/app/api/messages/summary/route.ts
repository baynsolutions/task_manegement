import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getTotalUnread } from "@/lib/queries/messages";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ unread: 0 }, { status: 401 });
  }
  const unread = await getTotalUnread(session.user.id);
  return NextResponse.json({ unread });
}
