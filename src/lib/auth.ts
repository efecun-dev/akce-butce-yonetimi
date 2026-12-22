import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { getDb } from "@/lib/db";

/**
 * Akçe kimlik doğrulama yapılandırması (Better Auth).
 * Belgeler: https://www.better-auth.com/docs
 *
 * Gerekli ortam değişkenleri: BETTER_AUTH_SECRET, BETTER_AUTH_URL
 * İsteğe bağlı: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET (ikisi de doluysa Google ile giriş açılır)
 */

/** Google ile giriş yapılandırılmış mı? Giriş sayfası düğmeyi buna göre gösterir. */
export function isGoogleEnabled(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

function createAuth() {
  return betterAuth({
    appName: "Akçe",
    database: prismaAdapter(getDb(), { provider: "postgresql" }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      // Kayıttan sonra kullanıcı doğrudan oturum açmış olur
      autoSignIn: true,
    },
    socialProviders: isGoogleEnabled()
      ? {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
            // Birden çok Google hesabı olanlar her seferinde hesap seçebilsin
            prompt: "select_account",
          },
        }
      : undefined,
    account: {
      accountLinking: {
        // Aynı e-postayla önce şifreyle kayıt olan biri Google ile girince tek hesapta birleşir.
        // Better Auth bunu yalnızca Google e-postayı doğrulanmış bildirdiğinde yapar.
        enabled: true,
      },
    },
    session: {
      // 30 gün; her gün kullanımda süre uzar
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
      // Oturum her istekte veritabanından okunmasın diye 5 dakikalık imzalı çerez önbelleği
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    advanced: {
      cookiePrefix: "akce",
      // Kimlikleri Prisma üretsin (@default(cuid())), diğer tablolarla aynı biçimde olsun
      database: { generateId: false },
    },
    // Google dönüşündeki hatalar giriş sayfasında Türkçe gösterilir (/giris?error=…)
    onAPIError: { errorURL: "/giris" },
    telemetry: { enabled: false },
    // nextCookies her zaman en sonda olmalı: server action'larda çerezleri yazar
    plugins: [nextCookies()],
  });
}

type Auth = ReturnType<typeof createAuth>;

// getDb gibi: örnek ilk kullanımda kurulur. Böylece build sırasında
// (veritabanı ve gizli anahtar yokken) modül yüklenince hata vermez.
const globalForAuth = globalThis as unknown as { akceAuth?: Auth };

/** Paylaşılan Better Auth örneği. Yalnızca sunucu tarafında kullanılır. */
export function getAuth(): Auth {
  if (!globalForAuth.akceAuth) {
    globalForAuth.akceAuth = createAuth();
  }
  return globalForAuth.akceAuth;
}

export type Session = Auth["$Infer"]["Session"];
