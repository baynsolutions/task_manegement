"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { createTaskAction, type ActionResult } from "@/lib/actions/tasks";

const initial: ActionResult = { ok: true };

type Employee = { id: string; name: string; email: string };

function defaultDeadline(): string {
  // Local datetime-local value, 2 days out, rounded to the hour.
  const d = new Date(Date.now() + 1000 * 60 * 60 * 48);
  d.setMinutes(0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function CreateTaskForm({ employees }: { employees: Employee[] }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(createTaskAction, initial);
  const formRef = useRef<HTMLFormElement>(null);
  const submittedRef = useRef(false);

  useEffect(() => {
    if (submittedRef.current && !pending && state.ok && !state.error) {
      formRef.current?.reset();
      setOpen(false);
      submittedRef.current = false;
    }
  }, [pending, state]);

  if (employees.length === 0) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
        No active employees in this branch yet. Add employees before creating
        print jobs.
      </div>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-ink-soft"
      >
        + New print job
      </button>
    );
  }

  return (
    <form
      ref={formRef}
      action={action}
      onSubmit={() => {
        submittedRef.current = true;
      }}
      className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-zinc-900">New print job</h2>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-sm text-zinc-500 hover:text-zinc-800"
        >
          Cancel
        </button>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="title" className="block text-sm font-medium text-zinc-700">
          Title
        </label>
        <input
          id="title"
          name="title"
          required
          maxLength={160}
          placeholder="e.g. 500x A5 flyers — matte"
          className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="description"
          className="block text-sm font-medium text-zinc-700"
        >
          Print specs / description
        </label>
        <textarea
          id="description"
          name="description"
          required
          rows={4}
          placeholder="Paper stock, size, color profile, finishing, quantity…"
          className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="assignedToId"
            className="block text-sm font-medium text-zinc-700"
          >
            Assign to
          </label>
          <select
            id="assignedToId"
            name="assignedToId"
            required
            defaultValue=""
            className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
          >
            <option value="" disabled>
              Select employee…
            </option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="deadline"
            className="block text-sm font-medium text-zinc-700"
          >
            Deadline
          </label>
          <input
            id="deadline"
            name="deadline"
            type="datetime-local"
            required
            defaultValue={defaultDeadline()}
            className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
          />
        </div>
      </div>

      {state.error ? (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}

      <div className="flex justify-end gap-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-brand px-4 py-2 text-sm font-semibold text-ink transition hover:bg-brand-dark disabled:opacity-60"
        >
          {pending ? "Creating…" : "Create job"}
        </button>
      </div>
    </form>
  );
}
