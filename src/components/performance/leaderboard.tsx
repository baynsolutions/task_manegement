import type { LeaderboardEntry } from "@/lib/queries/performance";
import { Stars } from "@/components/ui/stars";

const MEDAL: Record<number, string> = { 1: "🥇", 2: "🥈", 3: "🥉" };

export function Leaderboard({
  entries,
  highlightUserId,
  showBranch = false,
}: {
  entries: LeaderboardEntry[];
  highlightUserId?: string;
  showBranch?: boolean;
}) {
  if (entries.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-zinc-300 bg-white p-6 text-center text-sm text-zinc-500">
        No employees yet.
      </p>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-zinc-200 bg-zinc-50 text-left text-xs text-zinc-500">
            <th className="px-3 py-2 font-medium">#</th>
            <th className="px-3 py-2 font-medium">Employee</th>
            {showBranch ? (
              <th className="px-3 py-2 font-medium">Branch</th>
            ) : null}
            <th className="px-3 py-2 text-center font-medium">Done</th>
            <th className="px-3 py-2 text-center font-medium">Quality</th>
            <th className="px-3 py-2 text-center font-medium">On-time</th>
            <th className="px-3 py-2 text-right font-medium">Score</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((e) => {
            const isMe = e.userId === highlightUserId;
            return (
              <tr
                key={e.userId}
                className={`border-b border-zinc-100 last:border-0 ${
                  isMe ? "bg-amber-50" : ""
                }`}
              >
                <td className="px-3 py-2 text-zinc-500">
                  {MEDAL[e.rank] ?? e.rank}
                </td>
                <td className="px-3 py-2">
                  <span className="font-medium text-zinc-800">{e.name}</span>
                  {isMe ? (
                    <span className="ml-1 text-[10px] font-medium text-amber-600">
                      (you)
                    </span>
                  ) : null}
                </td>
                {showBranch ? (
                  <td className="px-3 py-2 text-zinc-500">
                    {e.branchName ?? "—"}
                  </td>
                ) : null}
                <td className="px-3 py-2 text-center text-zinc-700">
                  {e.doneCount}
                </td>
                <td className="px-3 py-2 text-center">
                  {e.avgRating != null ? (
                    <span className="inline-flex items-center gap-1">
                      <Stars value={e.avgRating} className="text-xs" />
                      <span className="text-xs text-zinc-500">
                        {e.avgRating.toFixed(1)}
                      </span>
                    </span>
                  ) : (
                    <span className="text-xs text-zinc-400">—</span>
                  )}
                </td>
                <td className="px-3 py-2 text-center text-zinc-700">
                  {e.onTimeRate != null
                    ? `${Math.round(e.onTimeRate * 100)}%`
                    : "—"}
                </td>
                <td className="px-3 py-2 text-right font-semibold text-zinc-900">
                  {e.score}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
