import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { canMessage, getThread, markThreadRead } from "@/lib/queries/messages";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id || !session.user.role) {
    return NextResponse.json({ messages: [] }, { status: 401 });
  }

  const userId = new URL(request.url).searchParams.get("userId");
  if (!userId) {
    return NextResponse.json({ error: "Missing userId" }, { status: 400 });
  }

  const actor = {
    id: session.user.id,
    role: session.user.role,
    branchId: session.user.branchId ?? null,
  };

  if (!(await canMessage(actor, userId))) {
    return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  }

  // Opening/viewing a thread marks the other person's messages as read.
  await markThreadRead(actor.id, userId);
  const messages = await getThread(actor.id, userId);
  return NextResponse.json({ messages });
}
