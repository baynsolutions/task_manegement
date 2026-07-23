import type { NextAuthConfig } from "next-auth";
import {
  dashboardPathForRole,
  roleFromDashboardPath,
} from "@/lib/routes";
import type { RoleName } from "@/lib/domain";

/**
 * Edge-compatible Auth.js config (no Prisma / Node-only imports).
 * Used by middleware. Credentials provider is added in auth.ts (Node).
 */
export const authConfig = {
  providers: [],
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id!;
        token.role = user.role;
        token.branchId = user.branchId;
        token.picture = user.image;
      }
      if (trigger === "update" && session && "image" in session) {
        token.picture = session.image as string | undefined;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as RoleName;
        session.user.branchId = (token.branchId as string | null) ?? null;
        session.user.image = (token.picture as string | undefined) ?? null;
      }
      return session;
    },
    authorized({ auth, request }) {
      const { pathname } = request.nextUrl;
      const isLoggedIn = !!auth?.user;
      const isLogin = pathname.startsWith("/login");
      const isDashboard = pathname.startsWith("/dashboard");
      // Plain Response.redirect breaks Server Action POSTs (RSC flight).
      const isServerAction = request.headers.has("next-action");

      if (isLogin) {
        if (isLoggedIn && auth.user?.role) {
          if (isServerAction) return true;
          return Response.redirect(
            new URL(
              dashboardPathForRole(auth.user.role),
              request.nextUrl.origin,
            ),
          );
        }
        return true;
      }

      if (!isDashboard) return true;
      if (!isLoggedIn || !auth.user?.role) return false;

      const requiredRole = roleFromDashboardPath(pathname);
      if (requiredRole && auth.user.role !== requiredRole) {
        if (isServerAction) return true;
        return Response.redirect(
          new URL(
            dashboardPathForRole(auth.user.role),
            request.nextUrl.origin,
          ),
        );
      }

      return true;
    },
  },
  trustHost: true,
} satisfies NextAuthConfig;
