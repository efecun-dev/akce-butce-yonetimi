import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard, FormSkeleton } from "@/components/auth/auth-card";
import { InvitationView } from "@/components/workspace/invitation-view";

export const metadata: Metadata = { title: "Davet · Akçe" };

export default function InvitationPage({ params }: PageProps<"/davet/[token]">) {
  return (
    <Suspense
      fallback={
        <AuthCard title="Davet" description="Davet bilgileri yükleniyor…">
          <FormSkeleton />
        </AuthCard>
      }
    >
      <InvitationView token={params.then((p) => p.token)} />
    </Suspense>
  );
}
