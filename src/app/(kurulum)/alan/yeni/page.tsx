import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/auth-card";
import { CreateWorkspaceForm } from "@/components/workspace/create-workspace-form";

export const metadata: Metadata = { title: "Yeni çalışma alanı · Akçe" };

export default function NewWorkspacePage() {
  return (
    <AuthCard
      title="Çalışma alanı oluştur"
      description="Bir ev bütçesi ya da bir şirket için ayrı alan aç. Türüne uygun gelir ve gider kategorileri hazır gelir."
    >
      <CreateWorkspaceForm />
    </AuthCard>
  );
}
