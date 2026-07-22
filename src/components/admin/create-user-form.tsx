"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { createUserAction, type AdminActionResult } from "@/lib/actions/admin";

const initial: AdminActionResult = { ok: true };

type BranchOption = { id: string; name: string; location: string };

export function CreateUserForm({
  branches,
  fixedBranchId,
  fixedBranchName,
  compact = false,
}: {
  branches: BranchOption[];
  fixedBranchId?: string;
  fixedBranchName?: string;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(createUserAction, initial);
  const formRef = useRef<HTMLFormElement>(null);
  const submittedRef = useRef(false);

  useEffect(() => {
    if (submittedRef.current && !pending && state.ok && !state.error) {
      formRef.current?.reset();
      setOpen(false);
      submittedRef.current = false;
    }
  }, [pending, state]);

  const branchFixed = Boolean(fixedBranchId);

  if (!branchFixed && branches.length === 0) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
        Create a branch first — every manager and employee belongs to one.
      </div>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          compact
            ? "rounded border border-zinc-300 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-100"
            : "rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50"
        }
      >
        + Add person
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
        <h3 className="text-base font-semibold text-zinc-900">
          Add manager or employee
        </h3>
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
            htmlFor="user-name"
            className="block text-sm font-medium text-zinc-700"
          >
            Full name
          </label>
          <input
            id="user-name"
            name="name"
            required
            maxLength={120}
            placeholder="e.g. Jane Doe"
            className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="user-email"
            className="block text-sm font-medium text-zinc-700"
          >
            Email
          </label>
          <input
            id="user-email"
            name="email"
            type="email"
            required
            placeholder="jane@printpress.local"
            className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="user-role"
            className="block text-sm font-medium text-zinc-700"
          >
            Role
          </label>
          <select
            id="user-role"
            name="role"
            required
            defaultValue="EMPLOYEE"
            className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
          >
            <option value="ADMIN">Branch manager</option>
            <option value="EMPLOYEE">Employee</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="user-branch"
            className="block text-sm font-medium text-zinc-700"
          >
            Branch
          </label>
          {branchFixed ? (
            <>
              <input type="hidden" name="branchId" value={fixedBranchId} />
              <div className="rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-700">
                {fixedBranchName}
              </div>
            </>
          ) : (
            <select
              id="user-branch"
              name="branchId"
              required
              defaultValue=""
              className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
            >
              <option value="" disabled>
                Select branch…
              </option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.location})
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <label
            htmlFor="user-password"
            className="block text-sm font-medium text-zinc-700"
          >
            Temporary password
          </label>
          <input
            id="user-password"
            name="password"
            type="text"
            required
            minLength={8}
            placeholder="At least 8 characters"
            className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
          />
          <p className="text-xs text-zinc-500">
            Share this with the person; they sign in with their email and this
            password.
          </p>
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
          {pending ? "Creating…" : "Create user"}
        </button>
      </div>
    </form>
  );
}
