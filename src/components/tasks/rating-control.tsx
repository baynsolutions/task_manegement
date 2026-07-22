"use client";

import { useActionState, useState } from "react";
import { rateTaskAction, type ActionResult } from "@/lib/actions/tasks";
import { Stars } from "@/components/ui/stars";

const initial: ActionResult = { ok: true };

export function RatingControl({
  taskId,
  rating,
  ratingNote,
  ratedByName,
  editable,
}: {
  taskId: string;
  rating: number | null;
  ratingNote: string | null;
  ratedByName: string | null;
  editable: boolean;
}) {
  if (!editable) {
    return (
      <div className="rounded-md bg-zinc-50 px-2 py-1.5">
        {rating == null ? (
          <p className="text-[11px] text-zinc-400">Quality: not rated yet</p>
        ) : (
          <div className="space-y-0.5">
            <div className="flex items-center gap-1 text-xs">
              <Stars value={rating} />
              <span className="font-medium text-zinc-700">{rating}/5</span>
            </div>
            {ratingNote ? (
              <p className="text-[11px] text-zinc-600 italic">“{ratingNote}”</p>
            ) : null}
            {ratedByName ? (
              <p className="text-[10px] text-zinc-400">Rated by {ratedByName}</p>
            ) : null}
          </div>
        )}
      </div>
    );
  }

  return <RateForm taskId={taskId} rating={rating} ratingNote={ratingNote} />;
}

function RateForm({
  taskId,
  rating,
  ratingNote,
}: {
  taskId: string;
  rating: number | null;
  ratingNote: string | null;
}) {
  const [state, action, pending] = useActionState(rateTaskAction, initial);
  const [selected, setSelected] = useState<number>(rating ?? 0);
  const [hover, setHover] = useState<number>(0);
  const shown = hover || selected;

  return (
    <form action={action} className="space-y-1.5 rounded-md bg-zinc-50 p-2">
      <input type="hidden" name="taskId" value={taskId} />
      <input type="hidden" name="rating" value={selected} />

      <div className="flex items-center gap-1">
        <div className="flex items-center" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setSelected(n)}
              onMouseEnter={() => setHover(n)}
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
              className={`px-0.5 text-base leading-none ${
                n <= shown ? "text-amber-500" : "text-zinc-300"
              } hover:text-amber-500`}
            >
              ★
            </button>
          ))}
        </div>
        <span className="text-[11px] text-zinc-500">
          {selected > 0 ? `${selected}/5` : "Rate quality"}
        </span>
      </div>

      <input
        name="note"
        defaultValue={ratingNote ?? ""}
        maxLength={500}
        placeholder="Feedback (optional)"
        className="w-full rounded border border-zinc-300 px-2 py-1 text-[11px] outline-none focus:ring-1 focus:ring-zinc-400"
      />

      <button
        type="submit"
        disabled={pending || selected < 1}
        className="w-full rounded-md bg-brand px-2 py-1 text-[11px] font-semibold text-zinc-900 hover:bg-brand-dark disabled:opacity-50"
      >
        {pending
          ? "Saving…"
          : rating != null
            ? "Update rating"
            : "Save rating"}
      </button>

      {state.error ? (
        <p className="text-[11px] text-red-600">{state.error}</p>
      ) : null}
    </form>
  );
}
