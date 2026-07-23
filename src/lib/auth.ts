import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { authConfig } from "@/lib/auth.config";
import { prisma } from "@/lib/prisma";
import type { RoleName } from "@/lib/domain";
import { loginSchema } from "@/lib/validators/auth";

/** How often JWT claims are re-checked against the database. */
const JWT_REVALIDATE_MS = 60_000;
/** After a DB failure, wait before retrying (avoids blocking every request). */
const JWT_REVALIDATE_BACKOFF_MS = 120_000;

let lastDbFailureAt = 0;

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  secret: process.env.AUTH_SECRET,
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const email = parsed.data.email.toLowerCase().trim();
        const user = await prisma.user.findUnique({
          where: { email },
          select: {
            id: true,
            name: true,
            email: true,
            passwordHash: true,
            role: true,
            branchId: true,
            isActive: true,
            avatarUrl: true,
          },
        });

        if (!user || !user.isActive) return null;

        const valid = await compare(parsed.data.password, user.passwordHash);
        if (!valid) return null;

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role as RoleName,
          branchId: user.branchId,
          image: user.avatarUrl ?? undefined,
        };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id!;
        token.role = user.role;
        token.branchId = user.branchId;
        token.picture = user.image;
        token.name = user.name;
        token.lastValidated = Date.now();
        lastDbFailureAt = 0;
        return token;
      }

      if (trigger === "update" && session && "image" in session) {
        token.picture = session.image as string | undefined;
      }

      const userId = token.id as string | undefined;
      if (!userId) return token;

      const last =
        typeof token.lastValidated === "number" ? token.lastValidated : 0;
      if (Date.now() - last < JWT_REVALIDATE_MS) return token;

      // Circuit breaker: don't block page renders while Neon is down/slow.
      if (Date.now() - lastDbFailureAt < JWT_REVALIDATE_BACKOFF_MS) {
        return token;
      }

      try {
        const dbUser = await prisma.user.findUnique({
          where: { id: userId },
          select: {
            role: true,
            branchId: true,
            isActive: true,
            avatarUrl: true,
            name: true,
          },
        });

        if (!dbUser || !dbUser.isActive) {
          return {};
        }

        token.role = dbUser.role as RoleName;
        token.branchId = dbUser.branchId;
        token.picture = dbUser.avatarUrl ?? undefined;
        token.name = dbUser.name;
        token.lastValidated = Date.now();
        lastDbFailureAt = 0;
      } catch (err) {
        lastDbFailureAt = Date.now();
        console.error(
          "[auth] JWT revalidate skipped (database unreachable):",
          err instanceof Error ? err.message : err,
        );
      }
      return token;
    },
  },
});
