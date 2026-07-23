"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import {
  clearBrandLogoAction,
  updateBrandSettingsAction,
  uploadBrandLogoAction,
  type AdminActionResult,
} from "@/lib/actions/admin";
import { BrandLogo } from "@/components/brand-logo";
import type { BrandSettings } from "@/lib/brand";

const initial: AdminActionResult = { ok: true };

type ColorField = {
  key: keyof Pick<
    BrandSettings,
    "colorInk" | "colorInkSoft" | "colorBrand" | "colorBrandDark"
  >;
  label: string;
  hint: string;
};

const COLORS: ColorField[] = [
  { key: "colorInk", label: "Deep ink", hint: "Primary dark (logo fill, buttons)" },
  { key: "colorInkSoft", label: "Soft ink", hint: "Hover / secondary dark" },
  { key: "colorBrand", label: "Gold accent", hint: "Logo stroke & highlights" },
  { key: "colorBrandDark", label: "Gold dark", hint: "Accent hover" },
];

export function BrandSettingsForm({ settings }: { settings: BrandSettings }) {
  const [draft, setDraft] = useState(settings);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const submittedRef = useRef(false);

  const [state, action, pending] = useActionState(
    updateBrandSettingsAction,
    initial,
  );
  const [logoState, logoAction, logoPending] = useActionState(
    async (prev: AdminActionResult, formData: FormData) => {
      const result = await uploadBrandLogoAction(prev, formData);
      if (result.ok) {
        setPreviewUrl((url) => {
          if (url) URL.revokeObjectURL(url);
          return null;
        });
      }
      return result;
    },
    initial,
  );
  const [clearState, clearAction, clearPending] = useActionState(
    clearBrandLogoAction,
    initial,
  );

  useEffect(() => {
    if (submittedRef.current && !pending && state.ok && !state.error) {
      setSaved(true);
      submittedRef.current = false;
    }
  }, [pending, state]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const liveSettings: BrandSettings = {
    ...draft,
    logoUrl: previewUrl ?? draft.logoUrl,
  };

  return (
    <div className="space-y-8">
      <section className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50/80 p-4">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900">Logo image</h3>
          <p className="text-xs text-zinc-500">
            Upload a square PNG/JPG (max 2 MB). Shown in the header, login, and
            home everywhere.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <BrandLogo variant="mark" settings={liveSettings} />
          <form action={logoAction} className="flex flex-wrap items-end gap-2">
            <div className="space-y-1">
              <label
                htmlFor="logo"
                className="block text-xs font-medium text-zinc-600"
              >
                Choose file
              </label>
              <input
                id="logo"
                name="logo"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                required
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) setPreviewUrl(URL.createObjectURL(f));
                  else setPreviewUrl(null);
                }}
                className="block w-full max-w-xs text-sm text-zinc-600 file:mr-3 file:rounded-md file:border-0 file:bg-ink file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
              />
            </div>
            <button
              type="submit"
              disabled={logoPending}
              className="rounded-md bg-ink px-3 py-2 text-xs font-semibold text-white hover:bg-ink-soft disabled:opacity-60"
            >
              {logoPending ? "Uploading…" : "Upload logo"}
            </button>
          </form>
          {settings.logoUrl ? (
            <form action={clearAction}>
              <button
                type="submit"
                disabled={clearPending}
                className="rounded-md border border-zinc-300 px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-white disabled:opacity-60"
              >
                {clearPending ? "Removing…" : "Use default monogram"}
              </button>
            </form>
          ) : null}
        </div>
        {logoState.error ? (
          <p className="text-xs text-red-600">{logoState.error}</p>
        ) : null}
        {clearState.error ? (
          <p className="text-xs text-red-600">{clearState.error}</p>
        ) : null}
      </section>

      <form
        action={action}
        onSubmit={() => {
          submittedRef.current = true;
          setSaved(false);
        }}
        className="space-y-6"
      >
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="brandName"
                className="block text-sm font-medium text-zinc-700"
              >
                Brand name
              </label>
              <input
                id="brandName"
                name="brandName"
                required
                maxLength={40}
                value={draft.brandName}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, brandName: e.target.value }))
                }
                className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
              />
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor="brandTagline"
                className="block text-sm font-medium text-zinc-700"
              >
                Tagline
              </label>
              <input
                id="brandTagline"
                name="brandTagline"
                required
                maxLength={60}
                value={draft.brandTagline}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, brandTagline: e.target.value }))
                }
                className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {COLORS.map((c) => (
                <div key={c.key} className="space-y-1.5">
                  <label
                    htmlFor={c.key}
                    className="block text-sm font-medium text-zinc-700"
                  >
                    {c.label}
                  </label>
                  <p className="text-[11px] text-zinc-500">{c.hint}</p>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label={`${c.label} picker`}
                      value={draft[c.key]}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, [c.key]: e.target.value }))
                      }
                      className="h-10 w-12 cursor-pointer rounded border border-zinc-300 bg-white p-1"
                    />
                    <input
                      id={c.key}
                      name={c.key}
                      required
                      pattern="^#[0-9A-Fa-f]{6}$"
                      value={draft[c.key]}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, [c.key]: e.target.value }))
                      }
                      className="w-full rounded-md border border-zinc-300 px-3 py-2 font-mono text-sm outline-none focus:ring-2 focus:ring-zinc-400"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <p className="text-sm font-medium text-zinc-700">Live preview</p>
            <div className="rounded-xl border border-zinc-200 bg-white p-6">
              <BrandLogo variant="full" tone="ink" settings={liveSettings} />
            </div>
            <div
              className="rounded-xl p-6"
              style={{ background: draft.colorInk }}
            >
              <BrandLogo variant="stacked" tone="light" settings={liveSettings} />
            </div>
          </div>
        </div>

        {state.error ? (
          <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {state.error}
          </p>
        ) : null}

        {saved ? (
          <p className="text-sm text-emerald-700">
            Saved. Brand colors apply across dashboards and the login page.
          </p>
        ) : null}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={pending}
            className="rounded-md bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-ink-soft disabled:opacity-60"
          >
            {pending ? "Saving…" : "Save brand & UI"}
          </button>
        </div>
      </form>
    </div>
  );
}
