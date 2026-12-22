"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Input } from "@/components/ui";
import { signIn } from "@/lib/auth-client";
import { authErrorMessage, safeRedirect } from "@/lib/auth-messages";
import { FormAlert, OrDivider } from "./form-alert";
import { GoogleButton } from "./google-button";
import { PasswordInput } from "./password-input";

export function SignInForm({ googleEnabled }: { googleEnabled: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeRedirect(searchParams.get("sonra"));
  const urlError = searchParams.get("error");

  const [error, setError] = useState<string | null>(urlError ? authErrorMessage(urlError) : null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);

    const { error } = await signIn.email({
      email: String(form.get("email")).trim(),
      password: String(form.get("password")),
      rememberMe: true,
    });

    if (error) {
      setError(authErrorMessage(error));
      setPending(false);
      return;
    }
    router.replace(next);
    router.refresh();
  }

  const signUpHref = next === "/panel" ? "/kayit" : `/kayit?sonra=${encodeURIComponent(next)}`;

  return (
    <div className="flex flex-col gap-5">
      <FormAlert message={error} />

      {googleEnabled && (
        <>
          <GoogleButton callbackURL={next} onError={setError} />
          <OrDivider />
        </>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          id="email"
          name="email"
          type="email"
          label="E-posta"
          autoComplete="email"
          inputMode="email"
          placeholder="ornek@eposta.com"
          required
          autoFocus
        />
        <PasswordInput
          id="password"
          name="password"
          label="Şifre"
          autoComplete="current-password"
          required
        />
        <Button type="submit" size="lg" className="mt-1 w-full" disabled={pending}>
          {pending ? "Giriş yapılıyor…" : "Giriş yap"}
        </Button>
      </form>

      <p className="text-muted text-center text-sm">
        Hesabın yok mu?{" "}
        <Link href={signUpHref} className="text-primary font-semibold hover:underline">
          Kayıt ol
        </Link>
      </p>
    </div>
  );
}
