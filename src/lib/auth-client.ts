import { createAuthClient } from "better-auth/react";

/**
 * Tarayıcı tarafı kimlik istemcisi: giriş, kayıt, çıkış ve oturum kancası.
 * Sunucu ile aynı kökte çalıştığı için adres vermeye gerek yok.
 */
export const authClient = createAuthClient();

export const { signIn, signUp, signOut, useSession } = authClient;
