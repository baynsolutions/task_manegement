import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";
import { NextResponse } from "next/server";

const { auth } = NextAuth(authConfig);

export default auth((req) => {
  if (!req.auth && req.nextUrl.pathname.startsWith("/dashboard")) {
    // Relative path only — never echo an open redirect target.
    const login = new URL("/login", req.nextUrl.origin);
    const next = req.nextUrl.pathname;
    if (next.startsWith("/") && !next.startsWith("//")) {
      login.searchParams.set("callbackUrl", next);
    }
    return NextResponse.redirect(login);
  }
  return NextResponse.next();
});

export const config = {
  matcher: ["/dashboard", "/dashboard/:path*", "/login"],
};
