import { redirect } from "next/navigation";

// Giriş sayfası Aşama 3'te gelecek; şimdilik doğrudan özet paneline gider
export default function Home() {
  redirect("/panel");
}
