"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import {
  createBranchAction,
  type AdminActionResult,
} from "@/lib/actions/admin";

const initial: AdminActionResult = { ok: true };

export function CreateBranchForm() {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(createBranchAction, initial);
  const formRef = useRef<HTMLFormElement>(null);
  const submittedRef = useRef(false);

  useEffect(() => {
    if (submittedRef.current && !pending && state.ok && !state.error) {
      formRef.current?.reset();
      setOpen(false);
      submittedRef.current = false;
    }
  }, [pending, state]);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-md bg-brand px-4 py-2 text-sm font-semibold text-zinc-900 hover:bg-brand-dark"
      >
        + New branch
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
        <h3 className="text-base font-semibold text-zinc-900">New branch</h3>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-sm text-zinc-500 hover:text-zinc-800"
        >
          Cancel
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="branch-name"
            className="block text-sm font-medium text-zinc-700"
          >
            Branch name
          </label>
          <input
            id="branch-name"
            name="name"
            required
            maxLength={120}
            placeholder="e.g. Uptown Press"
            className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="branch-location"
            className="block text-sm font-medium text-zinc-700"
          >
            Location
          </label>
          <input
            id="branch-location"
            name="location"
            required
            maxLength={160}
            placeholder="e.g. 42 High St"
            className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
          />
        </div>
      </div>

      {state.error ? (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-brand px-4 py-2 text-sm font-semibold text-zinc-900 hover:bg-brand-dark disabled:opacity-60"
        >
          {pending ? "Creating…" : "Create branch"}
        </button>
      </div>
    </form>
  );
}
