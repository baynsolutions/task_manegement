"use client";

import { useActionState } from "react";
import { revertTaskAction, type ActionResult } from "@/lib/actions/tasks";

const initial: ActionResult = { ok: true };

export function RevertButton({
  taskId,
  label,
}: {
  taskId: string;
  label: string;
}) {
  const [state, action, pending] = useActionState(revertTaskAction, initial);

  return (
    <form action={action} className="flex flex-col gap-1">
      <input type="hidden" name="taskId" value={taskId} />
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50 disabled:opacity-60"
      >
        {pending ? "Updating…" : `↶ ${label}`}
      </button>
      {state.error ? (
        <p className="text-xs text-red-600">{state.error}</p>
      ) : null}
    </form>
  );
}
