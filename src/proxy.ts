import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";

/**
 * Next.js 16 proxy (replaces deprecated middleware.ts).
 * Auth rules live in auth.config.ts `authorized` callback.
 */
const { auth } = NextAuth(authConfig);

export { auth as proxy };

export const config = {
  matcher: ["/dashboard", "/dashboard/:path*", "/login"],
};
