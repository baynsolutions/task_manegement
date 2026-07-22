import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  getRecentNotifications,
  getUnreadCount,
  markAllNotificationsRead,
} from "@/lib/notifications";

/**
 * GET /api/notifications
 *  - ?summary=1  → { unread } only (cheap badge poll)
 *  - default     → { unread, items }
 */
export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ unread: 0, items: [] }, { status: 401 });
  }

  const summaryOnly =
    new URL(request.url).searchParams.get("summary") === "1";

  if (summaryOnly) {
    const unread = await getUnreadCount(session.user.id);
    return NextResponse.json({ unread });
  }

  const [items, unread] = await Promise.all([
    getRecentNotifications(session.user.id, 12),
    getUnreadCount(session.user.id),
  ]);
  return NextResponse.json({ unread, items });
}

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  await markAllNotificationsRead(session.user.id);
  return NextResponse.json({ ok: true });
}
