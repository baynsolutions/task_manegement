"use client";

/**
 * Root client providers. SessionProvider lives only on the profile route
 * (see AuthSessionProvider) so the rest of the app stays free of that bundle.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  return children;
}
