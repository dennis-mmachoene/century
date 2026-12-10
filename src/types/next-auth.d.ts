import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    /** When this sign-in happened (seconds since 1970). Kept across token refreshes. */
    authTime?: number;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    authTime?: number;
  }
}
