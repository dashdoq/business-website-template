import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Role } from "@/generated/prisma/client";
import { getRequestPath, getT } from "@/i18n/server";
import { env } from "@/lib/env";
import { UserError } from "@/lib/errors";
import { hashPassword, sign, verifyPassword } from "./crypto";
import { db } from "./db";
import { clientKey, consume } from "./rate-limit";

export const SESSION_COOKIE = () => (env().APP_URL.startsWith("https") ? "__Secure-woolup.session" : "woolup.session");

declare module "next-auth" {
  interface User {
    role?: Role;
    sessionVersion?: number;
  }
  interface Session {
    uid?: string;
    sv?: number;
  }
}

class LoginLimited extends CredentialsSignin {
  code = "limited";
}
class LoginSuspended extends CredentialsSignin {
  code = "suspended";
}

let decoyHash: Promise<string> | undefined;

/** Takes the same time whether or not the account exists. */
export async function checkCredentials(email: string, password: string) {
  const user = await db.user.findUnique({ where: { email } });
  decoyHash ??= hashPassword("decoy");
  const valid = await verifyPassword(password, user?.passwordHash ?? (await decoyHash));
  if (!user?.passwordHash || !valid || user.deletedAt) return null;
  return user;
}

export const { handlers, auth, signIn, signOut } = NextAuth(() => ({
  secret: env().AUTH_SECRET,
  trustHost: true,
  session: { strategy: "jwt", maxAge: 14 * 24 * 60 * 60 },
  pages: { signIn: "/login" },
  cookies: {
    sessionToken: {
      name: SESSION_COOKIE(),
      options: { httpOnly: true, sameSite: "lax", path: "/", secure: env().APP_URL.startsWith("https") },
    },
  },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      // Limits live here rather than in the login form's action because this callback
      // can also be called directly.
      async authorize(input) {
        const email = String(input?.email ?? "").trim().toLowerCase().slice(0, 254);
        const password = String(input?.password ?? "").slice(0, 200);
        // Tight per account and visitor, wider per account: a stranger who keeps guessing is
        // stopped without locking the owner out.
        const account = sign("login", email).slice(0, 22);
        if (!(await consume(`login:${account}:${await clientKey()}`, 10, 15 * 60)) || !(await consume(`login:${account}`, 100, 15 * 60))) throw new LoginLimited();
        const user = await checkCredentials(email, password);
        if (!user) return null;
        if (user.suspendedAt) throw new LoginSuspended();
        return { id: user.id, role: user.role, sessionVersion: user.sessionVersion };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.role = user.role;
        token.sv = user.sessionVersion;
        delete token.email;
        delete token.name;
        delete token.picture;
      }
      return token;
    },
    session({ session, token }) {
      session.uid = token.sub;
      session.sv = token.sv as number | undefined;
      return session;
    },
  },
}));

/** Reads the account fresh from the database, so role changes and suspensions apply at once. */
export const getCurrentUser = cache(async () => {
  const session = await auth();
  if (!session?.uid) return null;
  const user = await db.user.findUnique({
    where: { id: session.uid },
    include: { seller: { select: { id: true, slug: true, shopName: true, status: true } } },
  });
  if (!user || user.deletedAt || user.suspendedAt || user.sessionVersion !== session.sv) return null;
  return user;
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

/** Only same-site paths, so a crafted link can't send people elsewhere after signing in. */
export function safeNext(value: unknown, fallback = "/"): string {
  if (typeof value !== "string" || !/^\/(?![/\\])/.test(value) || /[\s\\]/.test(value)) return fallback;
  return value;
}

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (user) return user;
  const { path } = await getT();
  redirect(path(`/login?next=${encodeURIComponent(await getRequestPath())}`));
}

export async function requireVerifiedUser(): Promise<CurrentUser> {
  const user = await requireUser();
  if (!user.emailVerifiedAt) {
    throw new UserError("Confirm your email address first. We sent you a link when you signed up; you can resend it from Account settings.");
  }
  return user;
}

export async function requireSeller() {
  const user = await requireUser();
  if (!user.seller || user.seller.status === "CLOSED") {
    const { path } = await getT();
    redirect(path("/sell"));
  }
  return { user, seller: user.seller };
}

/** For anything that changes the shop: suspended makers can look but not act. */
export async function requireActiveSeller() {
  const context = await requireSeller();
  if (context.seller.status !== "ACTIVE") {
    throw new UserError("Your shop is suspended, so this isn't available. Contact us if you think this is a mistake.");
  }
  return context;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/");
  return user;
}
