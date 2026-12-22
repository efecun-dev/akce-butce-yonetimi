import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard, FormSkeleton } from "@/components/auth/auth-card";
import { SignUpForm } from "@/components/auth/sign-up-form";
import { isGoogleEnabled } from "@/lib/auth";

export const metadata: Metadata = { title: "Kayıt ol · Akçe" };

export default function SignUpPage() {
  return (
    <AuthCard
      title="Akçe'ye hoş geldin"
      description="Ücretsiz hesabını oluştur, ev bütçeni ya da şirketini takip etmeye başla."
    >
      <Suspense fallback={<FormSkeleton />}>
        <SignUpForm googleEnabled={isGoogleEnabled()} />
      </Suspense>
    </AuthCard>
  );
}
