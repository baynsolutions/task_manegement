"use client";

import { useActionState, useEffect } from "react";
import { advanceTaskAction, type ActionResult } from "@/lib/actions/tasks";

const initial: ActionResult = { ok: true };

export function AdvanceButton({
  taskId,
  label,
}: {
  taskId: string;
  label: string;
}) {
  const [state, action, pending] = useActionState(advanceTaskAction, initial);

  useEffect(() => {
    if (state.error) {
      const t = setTimeout(() => {}, 4000);
      return () => clearTimeout(t);
    }
  }, [state.error]);

  return (
    <form action={action} className="flex flex-col gap-1">
      <input type="hidden" name="taskId" value={taskId} />
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-ink px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-ink-soft disabled:opacity-60"
      >
        {pending ? "Updating…" : label}
      </button>
      {state.error ? (
        <p className="text-xs text-red-600">{state.error}</p>
      ) : null}
    </form>
  );
}
