import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canMessage } from "@/lib/queries/messages";
import { sendMessageSchema } from "@/lib/validators/message";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id || !session.user.role) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = sendMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid message" },
      { status: 400 },
    );
  }

  const actor = {
    id: session.user.id,
    role: session.user.role,
    branchId: session.user.branchId ?? null,
  };

  if (actor.id === parsed.data.receiverId) {
    return NextResponse.json(
      { error: "You can't message yourself" },
      { status: 400 },
    );
  }

  if (!(await canMessage(actor, parsed.data.receiverId))) {
    return NextResponse.json(
      { error: "You can't message this person" },
      { status: 403 },
    );
  }

  const message = await prisma.message.create({
    data: {
      senderId: actor.id,
      receiverId: parsed.data.receiverId,
      content: parsed.data.content,
      taskId: parsed.data.taskId ?? null,
    },
    select: { id: true, content: true, timestamp: true },
  });

  return NextResponse.json({
    ok: true,
    message: {
      id: message.id,
      content: message.content,
      mine: true,
      timestamp: message.timestamp.toISOString(),
    },
  });
}
