import { prisma } from "@/lib/prisma";
import type { RoleName } from "@/lib/domain";

export type MessageActor = {
  id: string;
  role: RoleName;
  branchId: string | null;
};

export type ContactView = {
  id: string;
  name: string;
  role: RoleName;
  branchName: string | null;
  unread: number;
  lastMessage: string | null;
  lastAt: string | null;
};

export type ThreadMessage = {
  id: string;
  content: string;
  mine: boolean;
  timestamp: string;
};

const PREVIEW_LEN = 100;
const THREAD_LIMIT = 50;

/** Any active member may message any other active member. */
export async function canMessage(
  actor: MessageActor,
  otherUserId: string,
): Promise<boolean> {
  if (actor.id === otherUserId) return false;
  const match = await prisma.user.findFirst({
    where: { id: otherUserId, isActive: true },
    select: { id: true },
  });
  return match !== null;
}

function clip(text: string, max = PREVIEW_LEN): string {
  const t = text.trim();
  return t.length <= max ? t : `${t.slice(0, max - 1)}…`;
}

/**
 * Directory of people the actor can message.
 * Uses two SQL aggregations for unread + last preview (no N+1, no fat payload).
 */
export async function getContacts(actor: MessageActor): Promise<ContactView[]> {
  const [users, unreadRows, lastRows] = await Promise.all([
    prisma.user.findMany({
      where: { isActive: true, NOT: { id: actor.id } },
      orderBy: [{ name: "asc" }],
      select: {
        id: true,
        name: true,
        role: true,
        branch: { select: { name: true } },
      },
    }),
    prisma.$queryRaw<{ sender_id: string; cnt: bigint }[]>`
      SELECT sender_id, COUNT(*)::bigint AS cnt
      FROM messages
      WHERE receiver_id = ${actor.id} AND read_at IS NULL
      GROUP BY sender_id
    `,
    // One latest message per peer — Postgres DISTINCT ON, preview truncated.
    prisma.$queryRaw<{ peer_id: string; content: string; ts: Date }[]>`
      SELECT DISTINCT ON (peer_id)
        peer_id,
        LEFT(content, ${PREVIEW_LEN}) AS content,
        timestamp AS ts
      FROM (
        SELECT
          CASE
            WHEN sender_id = ${actor.id} THEN receiver_id
            ELSE sender_id
          END AS peer_id,
          content,
          timestamp
        FROM messages
        WHERE sender_id = ${actor.id} OR receiver_id = ${actor.id}
      ) t
      ORDER BY peer_id, timestamp DESC
    `,
  ]);

  const unreadBySender = new Map(
    unreadRows.map((r) => [r.sender_id, Number(r.cnt)]),
  );
  const lastByPeer = new Map(
    lastRows.map((r) => [
      r.peer_id,
      { content: r.content, timestamp: r.ts },
    ]),
  );

  const contacts = users.map((u) => {
    const last = lastByPeer.get(u.id);
    return {
      id: u.id,
      name: u.name,
      role: u.role as RoleName,
      branchName: u.branch?.name ?? null,
      unread: unreadBySender.get(u.id) ?? 0,
      lastMessage: last ? clip(last.content) : null,
      lastAt: last?.timestamp.toISOString() ?? null,
    };
  });

  return contacts.sort((a, b) => {
    if (a.unread !== b.unread) return b.unread - a.unread;
    if (a.lastAt && b.lastAt) return b.lastAt.localeCompare(a.lastAt);
    if (a.lastAt) return -1;
    if (b.lastAt) return 1;
    return a.name.localeCompare(b.name);
  });
}

export async function getTotalUnread(actorId: string): Promise<number> {
  const rows = await prisma.$queryRaw<{ count: bigint }[]>`
    SELECT COUNT(*)::bigint AS count
    FROM messages
    WHERE receiver_id = ${actorId} AND read_at IS NULL
  `;
  return Number(rows[0]?.count ?? 0);
}

/** Conversation between two people (oldest first). Capped for payload size. */
export async function getThread(
  actorId: string,
  otherId: string,
  limit = THREAD_LIMIT,
): Promise<ThreadMessage[]> {
  const rows = await prisma.message.findMany({
    where: {
      OR: [
        { senderId: actorId, receiverId: otherId },
        { senderId: otherId, receiverId: actorId },
      ],
    },
    orderBy: { timestamp: "desc" },
    take: limit,
    select: { id: true, content: true, senderId: true, timestamp: true },
  });

  return rows.reverse().map((m) => ({
    id: m.id,
    content: m.content,
    mine: m.senderId === actorId,
    timestamp: m.timestamp.toISOString(),
  }));
}

export async function markThreadRead(
  actorId: string,
  otherId: string,
): Promise<void> {
  await prisma.$executeRaw`
    UPDATE messages
    SET read_at = NOW()
    WHERE sender_id = ${otherId}
      AND receiver_id = ${actorId}
      AND read_at IS NULL
  `;
}
