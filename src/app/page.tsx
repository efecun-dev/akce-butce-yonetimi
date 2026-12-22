import { redirect } from "next/navigation";

// Ana adres özet paneline gider; giriş yapılmamışsa proxy önce /giris'e yönlendirir
export default function Home() {
  redirect("/panel");
}
