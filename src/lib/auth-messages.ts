/**
 * Better Auth hata kodlarının Türkçe karşılıkları.
 * Kodlar: https://www.better-auth.com/docs/reference/errors
 */
const messages: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "E-posta ya da şifre hatalı.",
  INVALID_EMAIL: "Geçerli bir e-posta adresi gir.",
  INVALID_PASSWORD: "Şifre hatalı.",
  USER_ALREADY_EXISTS: "Bu e-postayla kayıtlı bir hesap var. Giriş yapmayı dene.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Bu e-postayla kayıtlı bir hesap var. Giriş yapmayı dene.",
  PASSWORD_TOO_SHORT: "Şifre en az 8 karakter olmalı.",
  PASSWORD_TOO_LONG: "Şifre en fazla 128 karakter olabilir.",
  USER_NOT_FOUND: "Bu e-postayla kayıtlı bir hesap bulunamadı.",
  FAILED_TO_CREATE_USER: "Hesap oluşturulamadı. Biraz sonra tekrar dene.",
  FAILED_TO_CREATE_SESSION: "Oturum açılamadı. Biraz sonra tekrar dene.",
  PROVIDER_NOT_FOUND: "Google ile giriş şu an kullanılamıyor.",
  // Google dönüşünde adres çubuğuna gelen hatalar (?error=…)
  access_denied: "Google girişi iptal edildi.",
  state_mismatch: "Google girişi zaman aşımına uğradı. Tekrar dene.",
  state_not_found: "Google girişi zaman aşımına uğradı. Tekrar dene.",
  account_not_linked: "Bu e-posta başka bir giriş yöntemiyle kayıtlı. Şifrenle giriş yap.",
  unable_to_link_account: "Google hesabı mevcut hesabına bağlanamadı.",
  unable_to_create_user: "Google hesabıyla kayıt oluşturulamadı.",
  email_not_found: "Google hesabından e-posta adresi alınamadı.",
};

const fallback = "Bir şeyler ters gitti. Biraz sonra tekrar dene.";

/** Hata koduna (ya da HTTP durumuna) uygun Türkçe mesajı döndürür. */
export function authErrorMessage(error: { code?: string; status?: number } | string | null) {
  if (!error) return fallback;
  if (typeof error === "string") return messages[error] ?? fallback;
  if (error.status === 429) return "Çok fazla deneme yapıldı. Birkaç dakika bekleyip tekrar dene.";
  return (error.code && messages[error.code]) || fallback;
}

/**
 * Giriş sonrası dönülecek adres. Yalnızca uygulama içi yollar kabul edilir;
 * "//kotu.site" ya da "https://…" gibi dış adresler /panel'e çevrilir.
 */
export function safeRedirect(target: string | null | undefined, fallbackPath = "/panel") {
  if (!target || !target.startsWith("/") || target.startsWith("//") || target.startsWith("/\\")) {
    return fallbackPath;
  }
  return target;
}
