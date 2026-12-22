# Akçe

Aileler ve şirketler için gelir-gider takip uygulaması. Bir evin aylık bütçesini ya da bir şirketin nakit akışını tek yerden izlemeyi, paranın nereden gelip nereye gittiğini görmeyi sağlar.

## Özellikler (planlanan)

- **Çalışma alanları:** "Ev bütçesi" ve "Şirket" alanları, üye daveti ve roller
- **İşlemler:** gelir, gider, transfer, tekrarlayan işlemler ve CSV içe aktarma
- **Bütçeler:** kategori bazında aylık limitler ve aşım uyarıları
- **Özet paneli:** aylık gelir, gider, net bakiye ve grafikler
- **Nakit akışı:** gelirlerden giderlere akan Sankey görünümü
- **Raporlar:** ay karşılaştırma, CSV, Excel ve PDF dışa aktarma

## Teknolojiler

| Katman       | Seçim                              |
| ------------ | ---------------------------------- |
| Uygulama     | Next.js 16 (App Router) + React 19 |
| Dil          | TypeScript                         |
| Stil         | Tailwind CSS 4                     |
| Kod kalitesi | ESLint + Prettier + Vitest         |
| Veritabanı   | PostgreSQL + Prisma 7              |
| Kimlik       | Better Auth                        |

## Gereksinimler

- Node.js 22.12 veya üstü (`node -v` ile kontrol et)
- npm
- PostgreSQL veritabanı: [Supabase](https://supabase.com) projesi ya da yerelde Docker ile `npm run db:up`

## Kurulum

```bash
git clone https://github.com/efecun-dev/akce.git
cd akce
npm install
cp .env.example .env.local   # DATABASE_URL, DIRECT_URL ve BETTER_AUTH_SECRET değerlerini doldur
npm run dev
```

`BETTER_AUTH_SECRET` için `npx auth@latest secret` komutunun ürettiği değeri `.env.local` dosyasına yapıştır.

Veritabanının çalıştığını http://localhost:3000/api/saglik adresinden kontrol edebilirsin: `{"durum":"ok","veritabani":"ok"}` görmelisin.

### Tabloları kurma ve örnek veri

```bash
npm run db:deploy   # migration'ları uygular, tabloları oluşturur
npm run db:seed     # "Ev bütçesi" ve "Şirket" örnek verisini yükler
```

Örnek veri `demo@akce.local` kullanıcısına ait iki çalışma alanı kurar: Ekim–Aralık 2026 işlemleri, hesaplar, kategoriler ve bütçeler. Aralık toplamları nakit akışı tasarımıyla aynıdır. Demo kullanıcının giriş bilgileri: `demo@akce.local` / `akce-demo-2026` (yalnızca geliştirme içindir). Komut tekrar çalıştırıldığında yalnızca demo verisini silip yeniden kurar, diğer kullanıcılara dokunmaz.

### Veritabanı: Supabase

1. Supabase panelinde projeyi aç ve üstteki **Connect** düğmesine tıkla.
2. **Transaction pooler** bağlantısını `.env.local` içindeki `DATABASE_URL`'e, **Session pooler** bağlantısını `DIRECT_URL`'e yapıştır. İkisinin sonuna da `?uselibpqcompat=true&sslmode=require` ekle.
3. `[YOUR-PASSWORD]` yerine veritabanı şifreni yaz. Şifreyi unuttuysan **Project Settings › Database › Reset database password**.

Uygulama `DATABASE_URL` ile, migration komutları `DIRECT_URL` ile bağlanır. "Direct connection" (`db.<ref>.supabase.co`) yalnızca IPv6 destekler; ağın IPv6 desteklemiyorsa bağlanamaz, bu yüzden havuz (pooler) adresleri kullanılır.

Tablolara yalnızca uygulama üzerinden erişilir. Supabase'in otomatik REST API'si (Data API) kullanılmadığı için **Project Settings › Data API** bölümünden kapatılması önerilir.

### Veritabanı: yerel Docker

```bash
npm run db:up
```

`.env.local` içinde `DATABASE_URL="postgresql://akce:akce@localhost:5432/akce?schema=public"` kullan, `DIRECT_URL` satırını sil.

### Google ile giriş (isteğe bağlı)

1. [Google Cloud Console](https://console.cloud.google.com)'da bir proje aç (ör. "Akçe").
2. **Google Auth Platform › Branding**: uygulama adı "Akçe" ve destek e-postası gir.
3. **Audience**: kullanıcı türü **External**. Uygulama "Testing" durumundayken yalnızca **Test users** listesine eklenen Google hesapları giriş yapabilir.
4. **Clients › Create client › Web application**:
   - Authorized JavaScript origins: `http://localhost:3000`
   - Authorized redirect URIs: `http://localhost:3000/api/auth/callback/google`
5. Oluşan **Client ID** ve **Client secret** değerlerini `.env.local` içindeki `GOOGLE_CLIENT_ID` ve `GOOGLE_CLIENT_SECRET` satırlarına yaz, geliştirme sunucusunu yeniden başlat.

Canlıya alırken aynı istemciye `https://alan-adin.com` ve `https://alan-adin.com/api/auth/callback/google` adreslerini de ekle. İki değişken boşsa Google ile giriş kapalı kalır, e-posta ve şifre girişi çalışmaya devam eder.

### E-postayla davet (isteğe bağlı)

Ayarlar › Üyeler bölümünden sahip ve yöneticiler bir e-posta adresini davet edebilir. Davet bağlantısı 7 gün geçerlidir ve yalnızca davet edilen adresle giriş yapan kişi tarafından kabul edilebilir.

E-postaların gerçekten gönderilmesi için `.env.local` dosyasına bir SMTP hesabı yaz (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM`). Bu ayarlar boşsa davet yine oluşturulur ve bağlantı ekranda kopyalanmak üzere gösterilir.

## Komutlar

| Komut                  | Açıklama                                           |
| ---------------------- | -------------------------------------------------- |
| `npm run dev`          | Geliştirme sunucusunu başlatır                     |
| `npm run build`        | Üretim için derler                                 |
| `npm start`            | Derlenmiş uygulamayı çalıştırır                    |
| `npm run lint`         | ESLint ile kodu denetler                           |
| `npm run lint:fix`     | Düzeltilebilen lint hatalarını onarır              |
| `npm run format`       | Prettier ile tüm dosyaları biçimler                |
| `npm run format:check` | Biçim hatalarını raporlar                          |
| `npm run typecheck`    | TypeScript tip kontrolü yapar                      |
| `npm test`             | Birim ve veritabanı testleri (Docker gerekmez)     |
| `npm run test:watch`   | Testleri değişiklikte yeniden çalıştırır           |
| `npm run db:up`        | Yerel PostgreSQL'i Docker ile başlatır             |
| `npm run db:down`      | Yerel veritabanını durdurur                        |
| `npm run db:migrate`   | Şema değişikliğinden yeni migration üretir (yerel) |
| `npm run db:deploy`    | Bekleyen migration'ları uygular (Supabase, canlı)  |
| `npm run db:status`    | Migration durumunu gösterir                        |
| `npm run db:seed`      | Demo çalışma alanlarını örnek veriyle kurar        |
| `npm run db:studio`    | Prisma Studio ile verileri tarayıcıda açar         |
| `npm run db:generate`  | Prisma istemcisini yeniden üretir                  |

## Proje yapısı

```
src/
  app/          Sayfalar ve yerleşimler (App Router)
  components/   Arayüz bileşenleri (ui, layout, theme, brand, accounts ...)
  lib/          Yardımcılar (biçimlendirme, tema, veritabanı)
  generated/    Prisma'nın ürettiği istemci (commit edilmez)
prisma/         Veritabanı şeması ve migration'lar
public/         Statik dosyalar (logo, ikonlar)
```

## Geliştirme kuralları

- Commit mesajları [Conventional Commits](https://www.conventionalcommits.org/tr/) biçiminde: `feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`
- Her aşama kendi dalında geliştirilir (örn. `faz-2-veritabani`) ve bitince `main` dalına birleştirilip etiketlenir (`v0.2`).
- Para tutarları float olarak değil, Decimal olarak saklanır.
- `.env.local` gibi gizli dosyalar commit edilmez; yeni bir değişken eklenince `.env.example` güncellenir.

## Yol haritası

| Aşama | İçerik                               | Sürüm |
| ----- | ------------------------------------ | ----- |
| 0     | Proje kurulumu                       | v0.0  |
| 1     | Tasarım sistemi ve uygulama iskeleti | v0.1  |
| 2     | Veritabanı                           | v0.2  |
| 3     | Kimlik doğrulama ve çalışma alanları | v0.3  |
| 4     | Hesaplar ve kategoriler              | v0.4  |
| 5     | Gelir ve gider işlemleri             | v0.5  |
| 6     | Bütçeler                             | v0.6  |
| 7     | Özet paneli                          | v0.7  |
| 8     | Nakit akışı (Sankey) ekranı          | v0.8  |
| 9     | Raporlar ve dışa aktarma             | v0.9  |
| 10    | Test, güvenlik ve yayına alma        | v1.0  |
