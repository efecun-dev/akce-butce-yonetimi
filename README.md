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
| Veritabanı   | PostgreSQL + Prisma (Aşama 2)      |
| Kimlik       | Auth.js (Aşama 3)                  |

## Gereksinimler

- Node.js 22.12 veya üstü (`node -v` ile kontrol et)
- npm

## Kurulum

```bash
git clone https://github.com/efecun-dev/akce.git
cd akce
npm install
cp .env.example .env.local
npm run dev
```

Ardından tarayıcıda http://localhost:3000 adresini aç.

## Komutlar

| Komut                  | Açıklama                                 |
| ---------------------- | ---------------------------------------- |
| `npm run dev`          | Geliştirme sunucusunu başlatır           |
| `npm run build`        | Üretim için derler                       |
| `npm start`            | Derlenmiş uygulamayı çalıştırır          |
| `npm run lint`         | ESLint ile kodu denetler                 |
| `npm run lint:fix`     | Düzeltilebilen lint hatalarını onarır    |
| `npm run format`       | Prettier ile tüm dosyaları biçimler      |
| `npm run format:check` | Biçim hatalarını raporlar                |
| `npm run typecheck`    | TypeScript tip kontrolü yapar            |
| `npm test`             | Birim testlerini çalıştırır (Vitest)     |
| `npm run test:watch`   | Testleri değişiklikte yeniden çalıştırır |

## Proje yapısı

```
src/
  app/          Sayfalar ve yerleşimler (App Router)
  components/   Arayüz bileşenleri (ui, layout, theme, brand)
  lib/          Yardımcılar (biçimlendirme, tema)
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
