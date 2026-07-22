"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RoleName } from "@/lib/domain";
import { startVisiblePoll } from "@/lib/browser/poll";

export type Contact = {
  id: string;
  name: string;
  role: RoleName;
  branchName: string | null;
  unread: number;
  lastMessage: string | null;
  lastAt: string | null;
};

type ThreadMessage = {
  id: string;
  content: string;
  mine: boolean;
  timestamp: string;
};

const ROLE_LABEL: Record<RoleName, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Manager",
  EMPLOYEE: "Employee",
};

function initials(name: string): string {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function clockTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function InboxClient({
  initialContacts = [],
}: {
  initialContacts?: Contact[];
}) {
  const [contacts, setContacts] = useState<Contact[]>(initialContacts);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ThreadMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const selected = useMemo(
    () => contacts.find((c) => c.id === selectedId) ?? null,
    [contacts, selectedId],
  );

  const loadContacts = useCallback(async () => {
    try {
      const res = await fetch("/api/messages/contacts", { cache: "no-store" });
      if (!res.ok) {
        setLoadError("Could not load people. Try refresh.");
        return;
      }
      const data = (await res.json()) as { contacts: Contact[] };
      setContacts(data.contacts);
      setLoadError(null);
    } catch {
      setLoadError("Could not load people. Try refresh.");
    }
  }, []);

  const loadThread = useCallback(async (userId: string) => {
    try {
      const res = await fetch(
        `/api/messages/thread?userId=${encodeURIComponent(userId)}`,
        { cache: "no-store" },
      );
      if (!res.ok) return;
      const data = (await res.json()) as { messages: ThreadMessage[] };
      setMessages(data.messages);
    } catch {
      /* transient */
    }
  }, []);

  useEffect(() => {
    return startVisiblePoll(loadContacts, 45_000, {
      runImmediately: initialContacts.length === 0,
    });
  }, [loadContacts, initialContacts.length]);

  useEffect(() => {
    if (!selectedId) return;
    return startVisiblePoll(() => loadThread(selectedId), 20_000);
  }, [selectedId, loadThread]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function selectContact(id: string) {
    if (!id) {
      setSelectedId(null);
      setMessages([]);
      return;
    }
    setSelectedId(id);
    setMessages([]);
    setError(null);
    await loadThread(id);
    loadContacts();
  }

  async function send() {
    const content = draft.trim();
    if (!content || !selectedId || sending) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/messages/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ receiverId: selectedId, content }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          typeof data.error === "string" ? data.error : "Could not send",
        );
        return;
      }
      setDraft("");
      setMessages((prev) => [...prev, data.message as ThreadMessage]);
      loadContacts();
    } catch {
      setError("Could not send — check your connection.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex h-[70vh] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-[0_24px_60px_-36px_rgba(10,22,40,0.45)]">
      {/* Recipient picker — always visible */}
      <div className="flex flex-wrap items-center gap-3 border-b border-line bg-gradient-to-r from-ink to-ink-soft px-4 py-3">
        <label
          htmlFor="message-to"
          className="text-[11px] font-semibold tracking-[0.2em] text-brand uppercase"
        >
          Send to
        </label>
        <select
          id="message-to"
          value={selectedId ?? ""}
          onChange={(e) => selectContact(e.target.value)}
          className="min-w-[220px] flex-1 rounded-md border border-transparent bg-white px-3 py-2 text-sm text-ink outline-none focus:ring-2 focus:ring-brand"
        >
          <option value="">Select a person…</option>
          {contacts.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
              {c.branchName ? ` · ${c.branchName}` : ""} — {ROLE_LABEL[c.role]}
              {c.unread > 0 ? ` (${c.unread} new)` : ""}
            </option>
          ))}
        </select>
        {loadError ? (
          <button
            type="button"
            onClick={loadContacts}
            className="text-xs font-medium text-red-600 underline"
          >
            {loadError}
          </button>
        ) : null}
      </div>

      <div className="flex min-h-0 flex-1">
        {/* Conversations */}
        <aside className="flex w-64 shrink-0 flex-col border-r border-brand-border sm:w-72">
          <div className="border-b border-brand-border px-4 py-2">
            <h2 className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">
              People
            </h2>
          </div>
          <div className="flex-1 overflow-y-auto">
            {contacts.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-zinc-400">
                No other active people yet.
              </p>
            ) : (
              contacts.map((c) => {
                const active = c.id === selectedId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => selectContact(c.id)}
                    className={`flex w-full items-center gap-3 border-b border-line/60 px-3 py-2.5 text-left transition hover:bg-brand-soft ${
                      active ? "bg-brand-soft" : ""
                    }`}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-ink text-xs font-semibold text-brand">
                      {initials(c.name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-medium text-zinc-800">
                          {c.name}
                        </span>
                        {c.unread > 0 ? (
                          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-zinc-900 px-1.5 text-[10px] font-semibold text-brand">
                            {c.unread}
                          </span>
                        ) : null}
                      </span>
                      <span className="block truncate text-xs text-zinc-400">
                        {c.lastMessage ??
                          `${ROLE_LABEL[c.role]}${c.branchName ? ` · ${c.branchName}` : ""}`}
                      </span>
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Thread */}
        <section className="flex min-w-0 flex-1 flex-col">
          {selected ? (
            <>
              <div className="flex items-center gap-3 border-b border-brand-border bg-white px-4 py-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-md bg-ink text-xs font-semibold text-brand">
                  {initials(selected.name)}
                </span>
                <div>
                  <p className="text-sm font-semibold text-zinc-800">
                    {selected.name}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {ROLE_LABEL[selected.role]}
                    {selected.branchName ? ` · ${selected.branchName}` : ""}
                  </p>
                </div>
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto bg-white px-4 py-4">
                {messages.length === 0 ? (
                  <p className="py-8 text-center text-sm text-zinc-400">
                    No messages yet. Say hello.
                  </p>
                ) : (
                  messages.map((m) => (
                    <div
                      key={m.id}
                      className={`flex ${m.mine ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${
                          m.mine
                            ? "rounded-br-sm bg-ink text-white"
                            : "rounded-bl-sm border border-line bg-surface-muted text-ink"
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words">
                          {m.content}
                        </p>
                        <p
                          className={`mt-0.5 text-[10px] ${
                            m.mine ? "text-zinc-700/70" : "text-zinc-400"
                          }`}
                        >
                          {clockTime(m.timestamp)}
                        </p>
                      </div>
                    </div>
                  ))
                )}
                <div ref={bottomRef} />
              </div>

              <div className="border-t border-brand-border bg-white p-3">
                {error ? (
                  <p className="mb-1 text-xs text-red-600">{error}</p>
                ) : null}
                <div className="flex items-end gap-2">
                  <textarea
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        send();
                      }
                    }}
                    rows={2}
                    maxLength={2000}
                    placeholder={`Message ${selected.name}…`}
                    className="max-h-32 flex-1 resize-none rounded-lg border border-brand-border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand"
                  />
                  <button
                    type="button"
                    onClick={send}
                    disabled={sending || draft.trim().length === 0}
                    className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-ink-soft disabled:opacity-50"
                  >
                    {sending ? "…" : "Send"}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center bg-white px-6 text-center text-sm text-zinc-400">
              Choose someone from the list or the “Send to” menu above.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
