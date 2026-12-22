"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { acceptInvitation } from "@/app/actions/invitations";
import { FormAlert } from "@/components/auth/form-alert";
import { Button } from "@/components/ui";
import { signOut } from "@/lib/auth-client";

/** Daveti kabul et; başarılı olursa sunucu panele yönlendirir */
export function AcceptInvitation({ token }: { token: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-3">
      <FormAlert message={error} />
      <Button
        size="lg"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await acceptInvitation(token);
            if (!result.ok) setError(result.error);
          })
        }
      >
        {pending ? "Katılınıyor…" : "Daveti kabul et"}
      </Button>
      <Link
        href="/panel"
        className="text-muted hover:text-text flex h-10 items-center justify-center text-sm font-semibold transition"
      >
        Şimdi değil
      </Link>
    </div>
  );
}

/** Çıkış yapıp aynı davet bağlantısına başka hesapla dönmek için */
export function SwitchAccountButton({ token }: { token: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      size="lg"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await signOut();
          router.replace(`/giris?sonra=${encodeURIComponent(`/davet/${token}`)}`);
        })
      }
    >
      Başka hesapla giriş yap
    </Button>
  );
}
