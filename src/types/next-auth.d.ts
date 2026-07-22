import type { DefaultSession } from "next-auth";
import type { RoleName } from "@/lib/domain";

declare module "next-auth" {
  interface User {
    role: RoleName;
    branchId: string | null;
  }

  interface Session {
    user: {
      id: string;
      role: RoleName;
      branchId: string | null;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: RoleName;
    branchId: string | null;
  }
}
