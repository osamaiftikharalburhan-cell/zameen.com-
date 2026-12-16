import type { NextAuthConfig } from "next-auth";

/**
 * Edge-safe Auth.js config shared by `auth.ts` and `middleware.ts`.
 * It must NOT import Prisma, bcrypt or any other Node-only module,
 * because middleware runs on the Edge runtime.
 */
export const authConfig = {
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  providers: [], // Added in auth.ts (Credentials needs Prisma + bcrypt).
  callbacks: {
    jwt({ token, user }) {
      // `user` is only present on sign-in; persist id + role into the token.
      if (user) {
        token.id = user.id as string;
        token.role = user.role;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.id;
      session.user.role = token.role;
      return session;
    },
  },
} satisfies NextAuthConfig;
