"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import {
  updateBranchAction,
  type AdminActionResult,
} from "@/lib/actions/admin";

const initial: AdminActionResult = { ok: true };

export function EditBranchForm({
  branchId,
  name,
  location,
}: {
  branchId: string;
  name: string;
  location: string;
}) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(updateBranchAction, initial);
  const formRef = useRef<HTMLFormElement>(null);
  const submittedRef = useRef(false);

  useEffect(() => {
    if (submittedRef.current && !pending && state.ok && !state.error) {
      setOpen(false);
      submittedRef.current = false;
    }
  }, [pending, state]);

  if (!open) {
    return (
      <div className="mt-2">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-md border border-zinc-300 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
        >
          Edit branch
        </button>
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      action={action}
      onSubmit={() => {
        submittedRef.current = true;
      }}
      className="mt-2 space-y-3 rounded-lg border border-zinc-200 bg-zinc-50 p-3"
    >
      <input type="hidden" name="branchId" value={branchId} />
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-zinc-800">Edit branch</p>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-xs text-zinc-500 hover:text-zinc-800"
        >
          Cancel
        </button>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="block text-xs font-medium text-zinc-600">
            Name
          </label>
          <input
            name="name"
            required
            maxLength={120}
            defaultValue={name}
            className="w-full rounded-md border border-zinc-300 px-2.5 py-1.5 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-zinc-600">
            Location
          </label>
          <input
            name="location"
            required
            maxLength={160}
            defaultValue={location}
            className="w-full rounded-md border border-zinc-300 px-2.5 py-1.5 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
          />
        </div>
      </div>
      {state.error ? (
        <p className="text-xs text-red-600">{state.error}</p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-ink px-3 py-1.5 text-xs font-semibold text-white hover:bg-ink-soft disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save branch"}
      </button>
    </form>
  );
}
