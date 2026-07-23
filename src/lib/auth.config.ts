import type { NextAuthConfig } from "next-auth";
import {
  dashboardPathForRole,
  isRoleName,
  roleFromDashboardPath,
} from "@/lib/routes";
import type { RoleName } from "@/lib/domain";

/**
 * Edge-compatible Auth.js config (no Prisma / Node-only imports).
 * Used by proxy.ts. Credentials provider is added in auth.ts (Node).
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
      const isLoggedIn = !!auth?.user?.id;
      const role = auth?.user?.role;
      const hasRole = isRoleName(role);
      const isLogin = pathname.startsWith("/login");
      const isDashboard = pathname.startsWith("/dashboard");

      if (isLogin) {
        if (isLoggedIn && hasRole) {
          return Response.redirect(
            new URL(dashboardPathForRole(role), request.nextUrl.origin),
          );
        }
        return true;
      }

      if (!isDashboard) return true;
      if (!isLoggedIn || !hasRole) return false;

      const requiredRole = roleFromDashboardPath(pathname);
      if (requiredRole && role !== requiredRole) {
        return Response.redirect(
          new URL(dashboardPathForRole(role), request.nextUrl.origin),
        );
      }

      return true;
    },
  },
  trustHost: true,
} satisfies NextAuthConfig;
