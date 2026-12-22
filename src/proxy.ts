import { NextResponse, type NextRequest } from "next/server";
import { getAuth } from "@/lib/auth";
import { safeRedirect } from "@/lib/auth-messages";

/** Yalnızca giriş yapmamış kullanıcıların göreceği sayfalar */
const AUTH_PAGES = new Set(["/giris", "/kayit"]);

/**
 * Korumalı sayfalar (Next.js 16 proxy, Node.js çalışma ortamı).
 * - Oturumu olmayan kullanıcı uygulama sayfalarından /giris'e yönlenir; döneceği adres ?sonra= ile taşınır.
 * - Oturumu olan kullanıcı /giris ve /kayit yerine panele yönlenir.
 *
 * Oturum yalnızca çerezin varlığına bakılarak değil, Better Auth ile doğrulanarak kontrol edilir;
 * böylece süresi dolmuş bir çerez yönlendirme döngüsüne yol açmaz.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isAuthPage = AUTH_PAGES.has(pathname);

  let session = null;
  let authHeaders = new Headers();
  try {
    const result = await getAuth().api.getSession({
      headers: request.headers,
      returnHeaders: true,
    });
    session = result.response;
    authHeaders = result.headers;
  } catch (error) {
    // Veritabanına ulaşılamazsa oturum yok sayılır: uygulama sayfaları açılmaz, giriş sayfası açılır
    console.error("Proxy: oturum doğrulanamadı", error);
  }

  let response: NextResponse;
  if (!session && !isAuthPage) {
    const url = new URL("/giris", request.url);
    const target = pathname + search;
    if (target !== "/" && target !== "/panel") url.searchParams.set("sonra", target);
    response = NextResponse.redirect(url);
  } else if (session && isAuthPage) {
    const next = safeRedirect(request.nextUrl.searchParams.get("sonra"));
    response = NextResponse.redirect(new URL(next, request.url));
  } else {
    response = NextResponse.next();
  }

  // Oturum yenilendiyse ya da silindiyse Better Auth'un çerezlerini tarayıcıya ilet
  for (const cookie of authHeaders.getSetCookie()) {
    response.headers.append("set-cookie", cookie);
  }
  return response;
}

export const config = {
  // API, Next.js dosyaları, görseller ve bileşen önizlemesi dışındaki her sayfa
  matcher: [
    "/((?!api/|_next/static|_next/image|brand/|favicon\\.ico|icon\\.png|apple-icon\\.png|bilesenler).*)",
  ],
};
