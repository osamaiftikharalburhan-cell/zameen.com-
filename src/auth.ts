import bcrypt from "bcryptjs";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";

import { authConfig } from "@/auth.config";
import { prisma } from "@/lib/prisma";
import { getClientIp, rateLimitAll, resetRateLimit } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validations/auth";

export const ACCOUNT_BLOCKED_CODE = "account_blocked";
export const RATE_LIMITED_CODE = "rate_limited";

/** Thrown for a correct password on a blocked account, so the login form can say why. */
class AccountBlockedError extends CredentialsSignin {
  code = ACCOUNT_BLOCKED_CODE;
}

/** Thrown when too many attempts came from this IP or for this email. */
class RateLimitedError extends CredentialsSignin {
  code = RATE_LIMITED_CODE;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      // The limit lives here (not only in loginAction) because Auth.js also exposes
      // POST /api/auth/callback/credentials, which would otherwise bypass it.
      async authorize(credentials, request) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const { password } = parsed.data;
        const email = parsed.data.email.toLowerCase();

        const limit = await rateLimitAll([
          ["loginIp", getClientIp(request.headers)],
          ["loginEmail", email],
        ]);
        if (!limit.success) throw new RateLimitedError();

        const user = await prisma.user.findUnique({
          where: { email },
        });

        // Users without a password (e.g. future OAuth-only accounts) can't use credentials.
        if (!user?.passwordHash) return null;

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) return null;

        // Checked after the password, so the message doesn't reveal which emails exist.
        if (user.isBlocked) throw new AccountBlockedError();

        // A successful login clears the per-email counter (the per-IP one keeps counting).
        await resetRateLimit("loginEmail", email);

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
          role: user.role,
        };
      },
    }),
  ],
});
