"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import {
  clearAvatarAction,
  updateProfileAction,
  uploadAvatarAction,
  type ProfileActionResult,
} from "@/lib/actions/profile";
import { UserAvatar } from "@/components/ui/user-avatar";

const initial: ProfileActionResult = { ok: true };

export type ProfileFormUser = {
  name: string;
  email: string;
  phone: string | null;
  jobTitle: string | null;
  bio: string | null;
  avatarUrl: string | null;
  roleLabel: string;
  branchLabel: string | null;
};

export function ProfileForm({ user }: { user: ProfileFormUser }) {
  const { update: updateSession } = useSession();
  const [state, action, pending] = useActionState(updateProfileAction, initial);
  const [avatarState, avatarAction, avatarPending] = useActionState(
    uploadAvatarAction,
    initial,
  );
  const [clearState, clearAction, clearPending] = useActionState(
    clearAvatarAction,
    initial,
  );
  const [saved, setSaved] = useState(false);
  const submittedRef = useRef(false);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (submittedRef.current && !pending && state.ok && !state.error) {
      setSaved(true);
      submittedRef.current = false;
    }
  }, [pending, state]);

  useEffect(() => {
    if (!avatarPending && avatarState.ok && "avatarUrl" in avatarState) {
      void updateSession({ image: avatarState.avatarUrl ?? null });
    }
  }, [avatarPending, avatarState, updateSession]);

  useEffect(() => {
    if (!clearPending && clearState.ok) {
      void updateSession({ image: null });
    }
  }, [clearPending, clearState, updateSession]);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const avatarSrc = preview ?? user.avatarUrl;

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-center gap-5 rounded-xl border border-zinc-200 bg-white p-5">
        <UserAvatar name={user.name} src={avatarSrc} size={80} className="rounded-full ring-1 ring-zinc-200" />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-lg font-semibold text-zinc-900">{user.name}</p>
          <p className="text-sm text-zinc-500">{user.email}</p>
          <p className="text-xs text-zinc-400">
            {user.roleLabel}
            {user.branchLabel ? ` · ${user.branchLabel}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <form action={avatarAction} className="flex flex-wrap items-end gap-2">
            <input
              name="avatar"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              required
              onChange={(e) => {
                const f = e.target.files?.[0];
                setPreview(f ? URL.createObjectURL(f) : null);
              }}
              className="max-w-[14rem] text-xs text-zinc-600 file:mr-2 file:rounded-md file:border-0 file:bg-ink file:px-2.5 file:py-1.5 file:text-xs file:font-semibold file:text-white"
            />
            <button
              type="submit"
              disabled={avatarPending}
              className="rounded-md bg-ink px-3 py-1.5 text-xs font-semibold text-white hover:bg-ink-soft disabled:opacity-60"
            >
              {avatarPending ? "Uploading…" : "Save photo"}
            </button>
          </form>
          {user.avatarUrl ? (
            <form action={clearAction}>
              <button
                type="submit"
                disabled={clearPending}
                className="rounded-md border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700"
              >
                Remove
              </button>
            </form>
          ) : null}
        </div>
        {avatarState.error ? (
          <p className="w-full text-xs text-red-600">{avatarState.error}</p>
        ) : null}
        {clearState.error ? (
          <p className="w-full text-xs text-red-600">{clearState.error}</p>
        ) : null}
      </section>

      <form
        action={action}
        onSubmit={() => {
          submittedRef.current = true;
          setSaved(false);
        }}
        className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5"
      >
        <h2 className="text-base font-semibold text-zinc-900">
          Personal details
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <label
              htmlFor="name"
              className="block text-sm font-medium text-zinc-700"
            >
              Display name
            </label>
            <input
              id="name"
              name="name"
              required
              maxLength={120}
              defaultValue={user.name}
              className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
            />
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="jobTitle"
              className="block text-sm font-medium text-zinc-700"
            >
              Job title
            </label>
            <input
              id="jobTitle"
              name="jobTitle"
              maxLength={80}
              defaultValue={user.jobTitle ?? ""}
              placeholder="e.g. Press operator"
              className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
            />
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="phone"
              className="block text-sm font-medium text-zinc-700"
            >
              Phone
            </label>
            <input
              id="phone"
              name="phone"
              maxLength={40}
              defaultValue={user.phone ?? ""}
              placeholder="Optional"
              className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <label
              htmlFor="bio"
              className="block text-sm font-medium text-zinc-700"
            >
              About
            </label>
            <textarea
              id="bio"
              name="bio"
              rows={3}
              maxLength={500}
              defaultValue={user.bio ?? ""}
              placeholder="Skills, shift notes, languages…"
              className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
            />
          </div>
        </div>

        {state.error ? (
          <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {state.error}
          </p>
        ) : null}
        {saved ? (
          <p className="text-sm text-emerald-700">Profile saved.</p>
        ) : null}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={pending}
            className="rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-soft disabled:opacity-60"
          >
            {pending ? "Saving…" : "Save profile"}
          </button>
        </div>
      </form>
    </div>
  );
}
