"use client";

import { SessionProvider } from "next-auth/react";

/** Scoped SessionProvider — only needed where useSession() runs (profile). */
export function AuthSessionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SessionProvider refetchOnWindowFocus={false}>{children}</SessionProvider>
  );
}
