import { PrismaAdapter } from "@auth/prisma-adapter";
import type { UserRole } from "@prisma/client";
import { cookies } from "next/headers";
import NextAuth, { type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Yandex from "next-auth/providers/yandex";
import { z } from "zod";

import { attachBrowserProjects } from "@/lib/auth/attach-projects";
import { issuePendingYandex, pendingSeconds, pendingYandex } from "@/lib/auth/yandex-registration";
import { adminCookieName, startYandexAdmin } from "@/lib/auth/admin-session";
import { studioReturnTo } from "@/lib/auth/studio-return";
import { verifyPassword } from "@/lib/auth/password";
import {
  type TelegramLoginPayload,
  verifyTelegramLogin,
} from "@/lib/auth/telegram";
import { prisma } from "@/lib/prisma";
import { getRuntimeSetting } from "@/lib/runtime-settings";

const passwordSchema = z.object({
  email: z.string().trim().email().max(200).transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(200),
});

const telegramSchema = z.object({
  id: z.string().min(1),
  first_name: z.string().optional(),
  last_name: z.string().optional(),
  username: z.string().optional(),
  photo_url: z.string().url().optional(),
  auth_date: z.string(),
  hash: z.string().min(1),
});

class AuthTimeoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthTimeoutError";
  }
}

async function withAuthTimeout<T>(operation: Promise<T>, timeoutMs = 8000) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      operation,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => {
          reject(new AuthTimeoutError("Authentication timed out."));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

const providers: NextAuthConfig["providers"] = [
  Credentials({
    id: "password",
    name: "Email и пароль",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Пароль", type: "password" },
    },
    async authorize(credentials) {
      try {
        const parsed = passwordSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const { email, password } = parsed.data;
        const user = await withAuthTimeout(
          prisma.user.findUnique({
            where: { email, provider: { not: "ANONYMOUS" } },
            select: {
              id: true,
              email: true,
              name: true,
              image: true,
              role: true,
              passwordHash: true,
            },
          }),
        );

        if (!user?.passwordHash || !await verifyPassword(password, user.passwordHash)) return null;
        return toAuthUser(user);
      } catch (error) {
        console.error("Password authorize failed", error);
        return null;
      }
    },
  }),
  Credentials({
    id: "telegram",
    name: "Telegram",
    credentials: {
      id: { label: "Telegram ID", type: "text" },
      first_name: { label: "Имя", type: "text" },
      last_name: { label: "Фамилия", type: "text" },
      username: { label: "Username", type: "text" },
      photo_url: { label: "Фото", type: "text" },
      auth_date: { label: "Дата авторизации", type: "text" },
      hash: { label: "Подпись", type: "text" },
    },
    async authorize(credentials) {
      try {
        const parsed = telegramSchema.safeParse(credentials);
        const botToken = await getRuntimeSetting("TELEGRAM_BOT_TOKEN");
        if (
          !parsed.success ||
          !botToken ||
          !verifyTelegramLogin(parsed.data as TelegramLoginPayload, botToken)
        ) {
          return null;
        }

        const user = await withAuthTimeout(
          prisma.user.findFirst({
            where: { telegramId: parsed.data.id, provider: { not: "ANONYMOUS" } },
            select: { id: true, email: true, name: true, image: true, role: true },
          }),
        );
        return user ? toAuthUser(user) : null;
      } catch (error) {
        console.error("Telegram authorize failed", error);
        return null;
      }
    },
  }),
];


if (process.env.AUTH_YANDEX_ID && process.env.AUTH_YANDEX_SECRET) {
  providers.unshift(
    Yandex({
      authorization: "https://oauth.yandex.ru/authorize?scope=login:email",
      checks: ["state", "pkce"],
      clientId: process.env.AUTH_YANDEX_ID,
      clientSecret: process.env.AUTH_YANDEX_SECRET,
    }),
  );
}


export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: {
    ...PrismaAdapter(prisma),
    // Do not let an OAuth callback create an account, even in a race where
    // an existing provider link is removed between signIn and adapter lookup.
    async createUser() {
      throw new Error("Account creation is disabled.");
    },
  },
  providers,
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 365,
    updateAge: 60 * 60 * 24 * 7,
  },
  jwt: {
    maxAge: 60 * 60 * 24 * 365,
  },
  pages: { signIn: "/login", error: "/login" },
  events: {
    async signIn({ user }) {
      if (!user.id) return;
      const jar = await cookies();
      jar.delete(adminCookieName);
      jar.delete(pendingYandex);
      const { authCookieName, readSessionToken } = await import("@/lib/auth/session");
      const previous = readSessionToken(jar.get(authCookieName)?.value);
      if (!previous) return;
      await attachBrowserProjects(previous.userId, user.id);
      // The new Auth.js login must not stay hidden behind the browser's guest session.
      jar.delete(authCookieName);
    },
  },
  trustHost: true,
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id ?? token.sub;
        token.email = user.email ?? token.email;
        token.role = (user as typeof user & { role?: UserRole }).role ?? "USER";
      }

      if (token.sub && !token.role) {
        try {
          const dbUser = await withAuthTimeout(
            prisma.user.findUnique({
              where: { id: token.sub },
              select: { role: true, email: true },
            }),
          );
          token.role = dbUser?.role ?? "USER";
          token.email = dbUser?.email ?? token.email;
        } catch (error) {
          console.error("JWT role hydration failed", error);
          token.role = "USER";
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
        session.user.email = token.email ?? session.user.email;
        (session.user as typeof session.user & { role: UserRole }).role =
          (token.role as UserRole | undefined) ?? "USER";
      }
      return session;
    },
    async redirect({ url, baseUrl }) {
      if (url.startsWith("/")) {
        return `${baseUrl}${url}`;
      }

      try {
        const target = new URL(url);
        return target.origin === baseUrl ? target.toString() : baseUrl;
      } catch {
        return baseUrl;
      }
    },
    async signIn({ user, account }) {
      if (!user.id || !account) return false;
      if (account.type === "credentials") return true; // authorize already checked a stored user.
      if (account.provider !== "yandex" || !account.providerAccountId) return false;
      const link = await withAuthTimeout(prisma.account.findUnique({
        where: {
          provider_providerAccountId: {
            provider: account.provider,
            providerAccountId: account.providerAccountId,
          },
        },
        select: { userId: true, user: { select: { provider: true } } },
      }));
      const jar = await cookies();
      const callback = jar.get("__Secure-authjs.callback-url") ?? jar.get("authjs.callback-url");
      const next = callback?.value && URL.canParse(callback.value) ? new URL(callback.value) : null;
      // The OAuth provider, state and PKCE have already been checked. End the
      // console flow here so it cannot register users or move browser drafts.
      if (next?.pathname === "/admin/continue") {
        if (link?.userId !== user.id || !await startYandexAdmin(user.id, account.providerAccountId)) {
          return "/admin?error=access";
        }
        return "/admin/continue";
      }
      if (!link) {
        const ticket = issuePendingYandex({ id: account.providerAccountId, email: user.email });
        if (!ticket) return "/login?error=YandexEmail";
        jar.set(pendingYandex, ticket, {
          httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax",
          path: "/", maxAge: pendingSeconds,
        });
        const path = next && studioReturnTo(next.pathname + next.search);
        return "/login/yandex" + (path ? "?next=" + encodeURIComponent(path) : "");
      }
      if (link.userId !== user.id) return false;
      if (link.user.provider === "ANONYMOUS") {
        // Old adapter-created Yandex users may still carry the provider's default.
        await withAuthTimeout(prisma.user.update({
          where: { id: link.userId }, data: { provider: "YANDEX" },
        }));
      }
      return true;
    },
  },
});

function toAuthUser(user: {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
  role: UserRole;
}) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    image: user.image,
    role: user.role,
  };
}
