import { DefaultSession } from "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      isSystemAdmin: boolean;
    } & DefaultSession["user"];
  }

  interface User {
    isSystemAdmin?: boolean;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    isSystemAdmin?: boolean;
  }
}
