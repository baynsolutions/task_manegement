import { prisma } from "@/lib/prisma";

export type LeaderboardEntry = {
  userId: string;
  name: string;
  branchName: string | null;
  doneCount: number;
  ratedCount: number;
  avgRating: number | null;
  onTimeCount: number;
  onTimeRate: number | null;
  score: number;
  rank: number;
};

type Agg = {
  done: number;
  ratingSum: number;
  ratedCount: number;
  onTime: number;
};

/**
 * Employee leaderboard. Score is intentionally simple and explainable:
 *   score = (# completed jobs) + (sum of quality ratings) + (# on-time)
 * so it rewards volume, quality, and punctuality together.
 *
 * Pass a branchId to scope to one branch (managers); omit for all (super admin).
 */
export async function getLeaderboard(
  opts: { branchId?: string | null } = {},
): Promise<LeaderboardEntry[]> {
  const branchWhere = opts.branchId ? { branchId: opts.branchId } : {};

  const [employees, doneTasks] = await Promise.all([
    prisma.user.findMany({
      where: { role: "EMPLOYEE", isActive: true, ...branchWhere },
      select: {
        id: true,
        name: true,
        branch: { select: { name: true } },
      },
    }),
    prisma.task.findMany({
      where: { status: "DONE", assignedTo: { role: "EMPLOYEE" }, ...branchWhere },
      select: {
        assignedToId: true,
        rating: true,
        completedAt: true,
        deadline: true,
      },
    }),
  ]);

  const byUser = new Map<string, Agg>();
  for (const t of doneTasks) {
    const agg =
      byUser.get(t.assignedToId) ??
      { done: 0, ratingSum: 0, ratedCount: 0, onTime: 0 };
    agg.done += 1;
    if (t.rating != null) {
      agg.ratingSum += t.rating;
      agg.ratedCount += 1;
    }
    if (t.completedAt && t.completedAt.getTime() <= t.deadline.getTime()) {
      agg.onTime += 1;
    }
    byUser.set(t.assignedToId, agg);
  }

  const entries = employees.map((e) => {
    const agg =
      byUser.get(e.id) ?? { done: 0, ratingSum: 0, ratedCount: 0, onTime: 0 };
    const avgRating = agg.ratedCount > 0 ? agg.ratingSum / agg.ratedCount : null;
    const onTimeRate = agg.done > 0 ? agg.onTime / agg.done : null;
    const score = agg.done + agg.ratingSum + agg.onTime;
    return {
      userId: e.id,
      name: e.name,
      branchName: e.branch?.name ?? null,
      doneCount: agg.done,
      ratedCount: agg.ratedCount,
      avgRating,
      onTimeCount: agg.onTime,
      onTimeRate,
      score,
    };
  });

  entries.sort(
    (a, b) =>
      b.score - a.score ||
      (b.avgRating ?? 0) - (a.avgRating ?? 0) ||
      b.doneCount - a.doneCount ||
      a.name.localeCompare(b.name),
  );

  return entries.map((e, i) => ({ ...e, rank: i + 1 }));
}
