import "server-only";
import NextAuth, { CredentialsSignin, type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { MongoDBAdapter } from "@auth/mongodb-adapter";
import { getMongoClient } from "@/lib/db/client";
import { ensureIndexes } from "@/lib/db/collections";
import { getEnv, isGoogleAuthEnabled } from "@/lib/env";
import { clientIpFrom, rateLimit } from "@/lib/security/rate-limit";
import { signInSchema } from "@/features/auth/schemas";
import { verifyPassword } from "@/features/auth/server/password";
import {
  applyNewUserDefaults,
  findCredentialUserByEmail,
} from "@/lib/repositories/users.repository";

/** Shown for every failed login, whatever the reason. */
class InvalidLogin extends CredentialsSignin {
  code = "invalid_credentials";
}

class RateLimited extends CredentialsSignin {
  code = "rate_limited";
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
        if (!byEmail.success || !byIp.success) throw new RateLimited();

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
      }),
    );
  }

  return {
    secret: env.AUTH_SECRET,
    adapter: MongoDBAdapter(
      async () => {
        await ensureIndexes();
        return getMongoClient();
      },
      { databaseName: env.MONGODB_DB },
    ),
    // Credentials login requires JWT sessions. The JWT is encrypted (JWE)
    // and stored in an HttpOnly, SameSite=Lax cookie (Secure over HTTPS).
    session: { strategy: "jwt", maxAge: SESSION_MAX_AGE },
    pages: { signIn: "/sign-in", error: "/sign-in" },
    providers,
    callbacks: {
      jwt({ token, user }) {
        if (user?.id) token.sub = user.id;
        return token;
      },
      session({ session, token }) {
        if (token.sub) session.user.id = token.sub;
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
        console.error(`[auth] ${error.name}`);
      },
      warn(code) {
        console.warn(`[auth] warning: ${code}`);
      },
      debug() {},
    },
  };
}

export const { handlers, auth, signIn, signOut } = NextAuth(() => buildConfig());
