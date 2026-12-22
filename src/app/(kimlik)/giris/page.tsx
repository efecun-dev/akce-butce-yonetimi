import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard, FormSkeleton } from "@/components/auth/auth-card";
import { SignInForm } from "@/components/auth/sign-in-form";
import { isGoogleEnabled } from "@/lib/auth";

export const metadata: Metadata = { title: "Giriş yap · Akçe" };

export default function SignInPage() {
  return (
    <AuthCard title="Tekrar hoş geldin" description="Bütçene devam etmek için giriş yap.">
      <Suspense fallback={<FormSkeleton />}>
        <SignInForm googleEnabled={isGoogleEnabled()} />
      </Suspense>
    </AuthCard>
  );
}
