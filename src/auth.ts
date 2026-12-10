import "server-only";
import NextAuth, { CredentialsSignin, type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import type { Adapter } from "next-auth/adapters";
import { MongoDBAdapter } from "@auth/mongodb-adapter";
import { getMongoClient } from "@/lib/db/client";
import { ensureIndexes } from "@/lib/db/collections";
import { getEnv, isGoogleAuthEnabled } from "@/lib/env";
import { logError } from "@/lib/log";
import { clientIpFrom, rateLimit } from "@/lib/security/rate-limit";
import { signInSchema } from "@/features/auth/schemas";
import { verifyPassword } from "@/features/auth/server/password";
import {
  applyNewUserDefaults,
  claimUnverifiedAccount,
  findCredentialUserByEmail,
} from "@/lib/repositories/users.repository";

/** Shown for every failed login, whatever the reason. */
class InvalidLogin extends CredentialsSignin {
  code = "invalid_credentials";
}

class RateLimited extends CredentialsSignin {
  code = "rate_limited";
}

class LimiterUnavailable extends CredentialsSignin {
  code = "unavailable";
}

/**
 * Century only needs to know which Google account is yours. Google's access,
 * refresh and ID tokens are never used, so they're never stored.
 */
function withoutOAuthTokens(adapter: Adapter): Adapter {
  const link = adapter.linkAccount;
  if (!link) return adapter;
  return {
    ...adapter,
    linkAccount: ({ userId, type, provider, providerAccountId }) =>
      link({ userId, type, provider, providerAccountId }),
  };
}

const SESSION_MAX_AGE = 30 * 24 * 60 * 60; // 30 days

/**
 * Built on each request (lazily), so env vars are read at runtime,
 * never at build time.
 */
function buildConfig(): NextAuthConfig {
  const env = getEnv();

  const providers: NextAuthConfig["providers"] = [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw, request) {
        // Pick only the two fields we expect, then validate strictly.
        const parsed = signInSchema.safeParse({
          email: raw?.email,
          password: raw?.password,
        });
        if (!parsed.success) throw new InvalidLogin();
        const { email, password } = parsed.data;

        const ip = clientIpFrom(request.headers);
        const [byEmail, byIp] = await Promise.all([
          rateLimit("signInEmail", email),
          rateLimit("signInIp", ip),
        ]);
        for (const check of [byEmail, byIp]) {
          if (!check.success) {
            throw check.reason === "unavailable" ? new LimiterUnavailable() : new RateLimited();
          }
        }

        const user = await findCredentialUserByEmail(email);
        const ok = await verifyPassword(password, user?.passwordHash ?? null);
        if (!user || !ok) throw new InvalidLogin();

        return { id: user.id, name: user.name, email: user.email };
      },
    }),
  ];

  if (isGoogleAuthEnabled()) {
    providers.push(
      Google({
        clientId: env.AUTH_GOOGLE_ID,
        clientSecret: env.AUTH_GOOGLE_SECRET,
        // Lets Google sign in to an existing account with the same email.
        // Safe only together with the signIn callback below, which requires a
        // verified Google email and removes the password from unconfirmed
        // accounts first (so a squatter's password stops working).
        allowDangerousEmailAccountLinking: true,
      }),
    );
  }

  return {
    secret: env.AUTH_SECRET,
    adapter: withoutOAuthTokens(
      MongoDBAdapter(
        async () => {
          await ensureIndexes();
          return getMongoClient();
        },
        { databaseName: env.MONGODB_DB },
      ),
    ),
    // Credentials login requires JWT sessions. The JWT is encrypted (JWE)
    // and stored in an HttpOnly, SameSite=Lax cookie (Secure over HTTPS).
    session: { strategy: "jwt", maxAge: SESSION_MAX_AGE },
    pages: { signIn: "/sign-in", error: "/sign-in" },
    providers,
    callbacks: {
      async signIn({ account, profile }) {
        if (account?.provider !== "google") return true;
        // Google tells us whether it has verified the address. Only trust verified ones.
        if (profile?.email_verified !== true || typeof profile.email !== "string") return false;
        await claimUnverifiedAccount(profile.email.trim().toLowerCase());
        return true;
      },
      jwt({ token, user }) {
        // `user` is only present at the moment of signing in.
        if (user?.id) {
          token.sub = user.id;
          token.authTime = Math.floor(Date.now() / 1000);
        }
        return token;
      },
      session({ session, token }) {
        if (token.sub) session.user.id = token.sub;
        if (token.authTime) session.authTime = token.authTime;
        return session;
      },
    },
    events: {
      async createUser({ user }) {
        // Users created by the adapter (Google) get Century defaults.
        if (user.id) await applyNewUserDefaults(user.id);
      },
    },
    logger: {
      // Never print error details that might include user data.
      error(error) {
        // Logs the error's `type` (e.g. "CallbackRouteError"), which survives minification.
        void logError("auth", "auth.js error", error);
      },
      warn(code) {
        console.warn(`[auth] warning: ${code}`);
      },
      debug() {},
    },
  };
}

export const { handlers, auth, signIn, signOut } = NextAuth(() => buildConfig());
