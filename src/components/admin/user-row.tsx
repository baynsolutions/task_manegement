"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import {
  moveUserBranchAction,
  resetUserPasswordAction,
  setUserActiveAction,
  type AdminActionResult,
} from "@/lib/actions/admin";
import type { RoleName } from "@/lib/domain";

const initial: AdminActionResult = { ok: true };

const ROLE_BADGE: Record<RoleName, string> = {
  SUPER_ADMIN: "bg-zinc-900 text-white",
  ADMIN: "bg-sky-50 text-sky-700 border border-sky-200",
  EMPLOYEE: "bg-zinc-100 text-zinc-600 border border-zinc-200",
};

const ROLE_LABEL: Record<RoleName, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Manager",
  EMPLOYEE: "Employee",
};

export type BranchUser = {
  id: string;
  name: string;
  email: string;
  role: RoleName;
  isActive: boolean;
};

type BranchOption = { id: string; name: string; location: string };

export function UserRow({
  user,
  currentUserId,
  currentBranchId,
  branches,
}: {
  user: BranchUser;
  currentUserId: string;
  currentBranchId: string;
  branches: BranchOption[];
}) {
  const [open, setOpen] = useState(false);
  const isSelf = user.id === currentUserId;
  const canMove = user.role !== "SUPER_ADMIN";
  const otherBranches = branches.filter((b) => b.id !== currentBranchId);

  return (
    <li
      className={`rounded-lg border px-3 py-2 ${
        user.isActive
          ? "border-zinc-100 bg-zinc-50/50"
          : "border-red-100 bg-red-50/40 opacity-90"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0">
          <Link
            href={`/dashboard/people/${user.id}`}
            className={`font-medium hover:underline ${user.isActive ? "text-zinc-800" : "text-zinc-500 line-through"}`}
          >
            {user.name}
          </Link>{" "}
          <span className="text-zinc-400">·</span>{" "}
          <span className="text-zinc-500">{user.email}</span>
          {!user.isActive ? (
            <span className="ml-1 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-medium text-red-600">
              dropped out
            </span>
          ) : null}
        </span>
        <div className="flex shrink-0 items-center gap-2">
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${ROLE_BADGE[user.role]}`}
          >
            {ROLE_LABEL[user.role]}
          </span>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="rounded border border-zinc-300 bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-600 hover:bg-zinc-100"
          >
            {open ? "Close" : "Manage"}
          </button>
        </div>
      </div>

      {open ? (
        <div className="mt-2 space-y-2 border-t border-zinc-200 pt-2">
          <ResetPasswordForm userId={user.id} />
          {canMove && otherBranches.length > 0 ? (
            <MoveBranchForm
              userId={user.id}
              branches={otherBranches}
            />
          ) : null}
          <ActiveToggle
            userId={user.id}
            isActive={user.isActive}
            disabled={isSelf}
          />
          {isSelf ? (
            <p className="text-[10px] text-zinc-400">
              This is your own account.
            </p>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

function ResetPasswordForm({ userId }: { userId: string }) {
  const [state, action, pending] = useActionState(
    resetUserPasswordAction,
    initial,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const [done, setDone] = useState(false);

  return (
    <form
      ref={formRef}
      action={async (fd) => {
        setDone(false);
        await action(fd);
        setDone(true);
        formRef.current?.reset();
      }}
      className="flex flex-wrap items-center gap-2"
    >
      <input type="hidden" name="userId" value={userId} />
      <input
        name="password"
        type="text"
        required
        minLength={8}
        placeholder="New password (min 8)"
        className="flex-1 rounded border border-zinc-300 px-2 py-1 text-xs outline-none focus:ring-1 focus:ring-zinc-400"
      />
      <button
        type="submit"
        disabled={pending}
        className="rounded bg-brand px-2.5 py-1 text-[11px] font-semibold text-zinc-900 hover:bg-brand-dark disabled:opacity-60"
      >
        {pending ? "Saving…" : "Reset password"}
      </button>
      {state.error ? (
        <span className="w-full text-[11px] text-red-600">{state.error}</span>
      ) : done && state.ok ? (
        <span className="w-full text-[11px] text-emerald-600">
          Password updated.
        </span>
      ) : null}
    </form>
  );
}

function MoveBranchForm({
  userId,
  branches,
}: {
  userId: string;
  branches: BranchOption[];
}) {
  const [state, action, pending] = useActionState(
    moveUserBranchAction,
    initial,
  );

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="userId" value={userId} />
      <select
        name="branchId"
        required
        defaultValue=""
        className="flex-1 rounded border border-zinc-300 bg-white px-2 py-1 text-xs outline-none focus:ring-1 focus:ring-zinc-400"
      >
        <option value="" disabled>
          Move to branch…
        </option>
        {branches.map((b) => (
          <option key={b.id} value={b.id}>
            {b.name}
          </option>
        ))}
      </select>
      <button
        type="submit"
        disabled={pending}
        className="rounded border border-zinc-300 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-60"
      >
        {pending ? "Moving…" : "Move"}
      </button>
      {state.error ? (
        <span className="w-full text-[11px] text-red-600">{state.error}</span>
      ) : null}
    </form>
  );
}

function ActiveToggle({
  userId,
  isActive,
  disabled,
}: {
  userId: string;
  isActive: boolean;
  disabled: boolean;
}) {
  const [state, action, pending] = useActionState(setUserActiveAction, initial);

  return (
    <form action={action} className="flex items-center gap-2">
      <input type="hidden" name="userId" value={userId} />
      <input
        type="hidden"
        name="isActive"
        value={isActive ? "false" : "true"}
      />
      <button
        type="submit"
        disabled={pending || disabled}
        className={`rounded px-2.5 py-1 text-[11px] font-medium disabled:opacity-50 ${
          isActive
            ? "border border-red-300 bg-white text-red-600 hover:bg-red-50"
            : "bg-emerald-600 text-white hover:bg-emerald-700"
        }`}
      >
        {pending
          ? "Updating…"
          : isActive
            ? "Deactivate (drop out)"
            : "Reactivate"}
      </button>
      {state.error ? (
        <span className="text-[11px] text-red-600">{state.error}</span>
      ) : null}
    </form>
  );
}
