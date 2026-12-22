"use client";

import { useState } from "react";
import { GoogleIcon } from "@/components/icons";
import { Button } from "@/components/ui";
import { signIn } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/auth-messages";

type GoogleButtonProps = {
  callbackURL: string;
  label?: string;
  onError: (message: string) => void;
};

export function GoogleButton({
  callbackURL,
  label = "Google ile devam et",
  onError,
}: GoogleButtonProps) {
  const [pending, setPending] = useState(false);

  async function handleClick() {
    setPending(true);
    // Başarılıysa tarayıcı Google'a yönlenir; dönüşte callbackURL açılır
    const { error } = await signIn.social({
      provider: "google",
      callbackURL,
      errorCallbackURL: "/giris",
    });
    if (error) {
      onError(authErrorMessage(error));
      setPending(false);
    }
  }

  return (
    <Button
      variant="secondary"
      size="lg"
      className="w-full"
      onClick={handleClick}
      disabled={pending}
    >
      <GoogleIcon />
      {pending ? "Google'a yönlendiriliyor…" : label}
    </Button>
  );
}
