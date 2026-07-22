"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import {
  deleteTaskAction,
  updateTaskAction,
  type ActionResult,
} from "@/lib/actions/tasks";
import type { TaskView } from "@/lib/task-ui";

const initial: ActionResult = { ok: true };

export type AssigneeOption = { id: string; name: string; email?: string };

function toDatetimeLocal(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function EditTaskControls({
  task,
  assignees,
}: {
  task: TaskView;
  assignees: AssigneeOption[];
}) {
  const [mode, setMode] = useState<"idle" | "edit" | "delete">("idle");
  const options = useMemo(() => {
    const map = new Map(assignees.map((a) => [a.id, a]));
    if (!map.has(task.assignedTo.id)) {
      map.set(task.assignedTo.id, {
        id: task.assignedTo.id,
        name: task.assignedTo.name,
      });
    }
    return [...map.values()];
  }, [assignees, task.assignedTo]);

  if (mode === "edit") {
    return (
      <EditTaskForm
        task={task}
        options={options}
        onClose={() => setMode("idle")}
      />
    );
  }

  if (mode === "delete") {
    return (
      <DeleteTaskForm taskId={task.id} onClose={() => setMode("idle")} />
    );
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      <button
        type="button"
        onClick={() => setMode("edit")}
        className="rounded-md border border-zinc-300 px-2 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-50"
      >
        Edit
      </button>
      <button
        type="button"
        onClick={() => setMode("delete")}
        className="rounded-md border border-red-200 px-2 py-1 text-[11px] font-medium text-red-700 hover:bg-red-50"
      >
        Delete
      </button>
    </div>
  );
}

function EditTaskForm({
  task,
  options,
  onClose,
}: {
  task: TaskView;
  options: AssigneeOption[];
  onClose: () => void;
}) {
  const [state, action, pending] = useActionState(updateTaskAction, initial);
  const submittedRef = useRef(false);

  useEffect(() => {
    if (submittedRef.current && !pending && state.ok && !state.error) {
      onClose();
      submittedRef.current = false;
    }
  }, [pending, state, onClose]);

  return (
    <form
      action={action}
      onSubmit={() => {
        submittedRef.current = true;
      }}
      className="space-y-2 rounded-lg border border-zinc-200 bg-zinc-50 p-2.5 text-left"
    >
      <input type="hidden" name="taskId" value={task.id} />
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold text-zinc-800">Edit print job</p>
        <button
          type="button"
          onClick={onClose}
          className="text-[11px] text-zinc-500 hover:text-zinc-800"
        >
          Cancel
        </button>
      </div>
      <input
        name="title"
        required
        maxLength={160}
        defaultValue={task.title}
        className="w-full rounded-md border border-zinc-300 px-2 py-1.5 text-xs outline-none focus:ring-2 focus:ring-zinc-400"
      />
      <textarea
        name="description"
        required
        rows={3}
        defaultValue={task.description}
        className="w-full rounded-md border border-zinc-300 px-2 py-1.5 text-xs outline-none focus:ring-2 focus:ring-zinc-400"
      />
      <select
        name="assignedToId"
        required
        defaultValue={task.assignedTo.id}
        className="w-full rounded-md border border-zinc-300 px-2 py-1.5 text-xs outline-none focus:ring-2 focus:ring-zinc-400"
      >
        {options.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name}
          </option>
        ))}
      </select>
      <input
        type="datetime-local"
        name="deadline"
        required
        defaultValue={toDatetimeLocal(task.deadline)}
        className="w-full rounded-md border border-zinc-300 px-2 py-1.5 text-xs outline-none focus:ring-2 focus:ring-zinc-400"
      />
      {state.error ? (
        <p className="text-[11px] text-red-600">{state.error}</p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-ink px-2 py-1.5 text-[11px] font-semibold text-white hover:bg-ink-soft disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}

function DeleteTaskForm({
  taskId,
  onClose,
}: {
  taskId: string;
  onClose: () => void;
}) {
  const [state, action, pending] = useActionState(deleteTaskAction, initial);

  return (
    <form
      action={action}
      className="space-y-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-left"
    >
      <input type="hidden" name="taskId" value={taskId} />
      <p className="text-[11px] text-red-800">
        Delete this print job permanently? This cannot be undone.
      </p>
      {state.error ? (
        <p className="text-[11px] text-red-700">{state.error}</p>
      ) : null}
      <div className="flex gap-1.5">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-[11px] font-medium text-zinc-700"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={pending}
          className="flex-1 rounded-md bg-red-600 px-2 py-1.5 text-[11px] font-semibold text-white hover:bg-red-700 disabled:opacity-60"
        >
          {pending ? "Deleting…" : "Delete"}
        </button>
      </div>
    </form>
  );
}
