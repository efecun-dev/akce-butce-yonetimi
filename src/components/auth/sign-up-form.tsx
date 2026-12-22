"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Input } from "@/components/ui";
import { signUp } from "@/lib/auth-client";
import { authErrorMessage, safeRedirect } from "@/lib/auth-messages";
import { FormAlert, OrDivider } from "./form-alert";
import { GoogleButton } from "./google-button";
import { PasswordInput } from "./password-input";

export const MIN_PASSWORD_LENGTH = 8;

export function SignUpForm({ googleEnabled }: { googleEnabled: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeRedirect(searchParams.get("sonra"));

  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password"));
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(authErrorMessage("PASSWORD_TOO_SHORT"));
      return;
    }

    setPending(true);
    setError(null);
    const { error } = await signUp.email({
      name: String(form.get("name")).trim(),
      email: String(form.get("email")).trim(),
      password,
    });

    if (error) {
      setError(authErrorMessage(error));
      setPending(false);
      return;
    }
    // Kayıt sonrası oturum otomatik açılır
    router.replace(next);
    router.refresh();
  }

  const signInHref = next === "/panel" ? "/giris" : `/giris?sonra=${encodeURIComponent(next)}`;

  return (
    <div className="flex flex-col gap-5">
      <FormAlert message={error} />

      {googleEnabled && (
        <>
          <GoogleButton callbackURL={next} label="Google ile kayıt ol" onError={setError} />
          <OrDivider />
        </>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          id="name"
          name="name"
          label="Ad soyad"
          autoComplete="name"
          placeholder="Adın ve soyadın"
          required
          maxLength={80}
          autoFocus
        />
        <Input
          id="email"
          name="email"
          type="email"
          label="E-posta"
          autoComplete="email"
          inputMode="email"
          placeholder="ornek@eposta.com"
          required
        />
        <PasswordInput
          id="password"
          name="password"
          label="Şifre"
          hint={`En az ${MIN_PASSWORD_LENGTH} karakter`}
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          maxLength={128}
          required
        />
        <Button type="submit" size="lg" className="mt-1 w-full" disabled={pending}>
          {pending ? "Hesap oluşturuluyor…" : "Hesap oluştur"}
        </Button>
      </form>

      <p className="text-muted text-center text-sm">
        Zaten hesabın var mı?{" "}
        <Link href={signInHref} className="text-primary font-semibold hover:underline">
          Giriş yap
        </Link>
      </p>
    </div>
  );
}
