import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";

/** Geçerli oturumu döndürür; giriş yapılmamışsa null. Server component, action ve route handler'larda kullanılır. */
export async function getSession() {
  return getAuth().api.getSession({ headers: await headers() });
}

/** Oturum yoksa giriş sayfasına yönlendirir, varsa oturumu döndürür. */
export async function requireSession() {
  const session = await getSession();
  if (!session) redirect("/giris");
  return session;
}
