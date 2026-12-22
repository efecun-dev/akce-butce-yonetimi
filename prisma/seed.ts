/**
 * Akçe örnek verisi (seed)
 *
 * Tasarımdaki iki çalışma alanını gerçekçi işlemlerle doldurur:
 *   - "Ev bütçesi" (aile): Ekim, Kasım ve Aralık 2026
 *   - "Şirket": Ekim, Kasım ve Aralık 2026
 * Aralık 2026 toplamları akış tasarımındaki rakamlarla birebir aynıdır.
 *
 * Çalıştırma: npm run db:seed
 *
 * Demo kullanıcıyla giriş: demo@akce.local / akce-demo-2026
 *
 * Betik yalnızca demo kullanıcısına (demo@akce.local) ait alanları siler ve
 * yeniden kurar; başka kullanıcıların verisine dokunmaz. İstediğin kadar
 * tekrar çalıştırabilirsin, sonuç her seferinde aynıdır.
 */
import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { hashPassword } from "better-auth/crypto";
import {
  AccountType,
  CategoryKind,
  MemberRole,
  PrismaClient,
  TransactionType,
  WorkspaceType,
} from "../src/generated/prisma/client";
import type { CategoryIconName } from "../src/lib/category-icon-names";

config({ path: [".env.local", ".env"], quiet: true });

const DEMO_EMAIL = "demo@akce.local";
/** Yalnızca yerel geliştirme ve deneme için; gerçek kullanıcılar kendi şifresini belirler */
const DEMO_PASSWORD = "akce-demo-2026";

/** Seed'in kapsadığı aylar (yıl, ay 1-12). Son ay tasarımdaki aydır. */
const MONTHS = [
  { year: 2026, month: 10 },
  { year: 2026, month: 11 },
  { year: 2026, month: 12 },
] as const;
/** Aralık'ta bu günden sonrasına işlem yazılmaz (bugünün tarihi) */
const LAST_DAY_OF_CURRENT_MONTH = 21;

// ---------------------------------------------------------------------------
// Yardımcılar
// ---------------------------------------------------------------------------

/** Her çalıştırmada aynı sayıları üreten küçük rastgele sayı üreteci (mulberry32) */
function createRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Random = ReturnType<typeof createRandom>;

/** Bir tutarı (kuruş) toplamı birebir korunarak n parçaya böler */
function split(totalKurus: number, parts: number, random: Random, roundTo = 100): number[] {
  if (parts === 1) return [totalKurus];
  const weights = Array.from({ length: parts }, () => 0.6 + random() * 0.8);
  const sum = weights.reduce((a, w) => a + w, 0);
  const result = weights.map((w) =>
    Math.max(roundTo, Math.round((totalKurus * w) / sum / roundTo) * roundTo),
  );
  // Yuvarlama farkını son parçaya ekle
  const diff = totalKurus - result.reduce((a, v) => a + v, 0);
  result[parts - 1] += diff;
  return result;
}

/** Aylık tutarı ±%12 oynatır (önceki aylar için), 50 TL'ye yuvarlar */
function vary(tl: number, random: Random, spread = 0.12): number {
  const factor = 1 - spread + random() * spread * 2;
  return Math.round((tl * factor) / 50) * 50;
}

const toKurus = (tl: number) => Math.round(tl * 100);
const toDecimal = (kurus: number) => (kurus / 100).toFixed(2);
const day = (year: number, month: number, d: number) => new Date(Date.UTC(year, month - 1, d));

function lastDay(year: number, month: number) {
  const isCurrent = year === 2026 && month === 12;
  return isCurrent ? LAST_DAY_OF_CURRENT_MONTH : new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Ay içinde, verilen sayıda işleme dağıtılmış günler */
function spreadDays(count: number, year: number, month: number, random: Random): number[] {
  const max = lastDay(year, month);
  return Array.from({ length: count }, (_, i) => {
    const base = ((i + 0.5) / count) * max;
    const jitter = (random() - 0.5) * (max / count) * 0.8;
    return Math.min(max, Math.max(1, Math.round(base + jitter)));
  }).sort((a, b) => a - b);
}

// ---------------------------------------------------------------------------
// Veri tanımları
// ---------------------------------------------------------------------------

type AccountKey = string;

type CategoryPlan = {
  key: string;
  name: string;
  icon: CategoryIconName;
  kind: CategoryKind;
  color: string;
  /** Aralık 2026 tutarı (TL). Alt kategorisi olanlarda alt kategorilerin toplamıdır. */
  amount?: number;
  /** Ayda kaç işleme bölüneceği */
  count?: number;
  /** Sabit gün(ler): kira, maaş gibi */
  days?: number[];
  /** Önceki aylarda tutar sabit mi kalsın */
  fixed?: boolean;
  account?: AccountKey;
  /** İşlem notları; sırayla kullanılır */
  notes?: string[];
  /** Aralık bütçesi (TL); verilmezse bütçe açılmaz */
  budget?: number;
  children?: CategoryPlan[];
};

type TransferPlan = {
  from: AccountKey;
  to: AccountKey;
  amount: number;
  day: number;
  note: string;
};

type WorkspacePlan = {
  name: string;
  type: WorkspaceType;
  seed: number;
  accounts: {
    key: AccountKey;
    name: string;
    type: AccountType;
    openingBalance: number;
    color: string;
  }[];
  defaultAccount: AccountKey;
  categories: CategoryPlan[];
  transfers: TransferPlan[];
};

const family: WorkspacePlan = {
  name: "Ev bütçesi",
  type: WorkspaceType.FAMILY,
  seed: 2026_1,
  accounts: [
    {
      key: "vadesiz",
      name: "Vadesiz hesap",
      type: AccountType.BANK,
      openingBalance: 24_500,
      color: "#6CA6F5",
    },
    {
      key: "nakit",
      name: "Nakit",
      type: AccountType.CASH,
      openingBalance: 1_500,
      color: "#F5C451",
    },
    {
      key: "birikim",
      name: "Birikim hesabı",
      type: AccountType.SAVINGS,
      openingBalance: 142_000,
      color: "#3DDC97",
    },
  ],
  defaultAccount: "vadesiz",
  categories: [
    // Gelirler (tasarım: ₺100.000)
    {
      key: "ana-maas",
      name: "Ana maaş",
      icon: "maas",
      kind: CategoryKind.INCOME,
      color: "#8BEFB5",
      amount: 48_000,
      days: [1],
      fixed: true,
      notes: ["Aylık maaş"],
    },
    {
      key: "ikinci-maas",
      name: "İkinci maaş",
      icon: "maas",
      kind: CategoryKind.INCOME,
      color: "#3DDC97",
      amount: 36_000,
      days: [5],
      fixed: true,
      notes: ["Aylık maaş"],
    },
    {
      key: "kira-geliri",
      name: "Kira geliri",
      icon: "anahtar",
      kind: CategoryKind.INCOME,
      color: "#1FC488",
      amount: 9_500,
      days: [3],
      fixed: true,
      notes: ["Daire kirası"],
    },
    {
      key: "serbest-is",
      name: "Serbest iş",
      icon: "bilgisayar",
      kind: CategoryKind.INCOME,
      color: "#12A472",
      amount: 6_500,
      count: 2,
      notes: ["Web sitesi projesi", "Logo tasarımı"],
    },
    // Giderler (tasarım: ₺77.500)
    {
      key: "kira",
      name: "Kira ve aidat",
      icon: "ev",
      kind: CategoryKind.EXPENSE,
      color: "#F2A06B",
      amount: 22_000,
      days: [2],
      fixed: true,
      notes: ["Kira ve aidat"],
      budget: 22_000,
    },
    {
      key: "market",
      name: "Market",
      icon: "market",
      kind: CategoryKind.EXPENSE,
      color: "#F5C451",
      amount: 14_500,
      count: 8,
      notes: [
        "Haftalık market",
        "Manav",
        "Haftalık market",
        "Kasap",
        "Haftalık market",
        "Fırın ve şarküteri",
        "Haftalık market",
        "Temizlik ürünleri",
      ],
      budget: 14_000,
    },
    {
      key: "kredi-karti",
      name: "Kredi kartı",
      icon: "kart",
      kind: CategoryKind.EXPENSE,
      color: "#F47C7C",
      amount: 9_000,
      days: [15],
      notes: ["Kart ekstresi"],
      budget: 10_000,
    },
    {
      key: "egitim",
      name: "Eğitim",
      icon: "egitim",
      kind: CategoryKind.EXPENSE,
      color: "#A78BFA",
      amount: 8_000,
      days: [4, 18],
      notes: ["Okul taksiti", "Kurs ve kırtasiye"],
      budget: 8_000,
    },
    {
      key: "faturalar",
      name: "Faturalar",
      icon: "fatura",
      kind: CategoryKind.EXPENSE,
      color: "#6CA6F5",
      budget: 7_000,
      children: [
        {
          key: "dogalgaz",
          name: "Doğalgaz",
          icon: "dogalgaz",
          kind: CategoryKind.EXPENSE,
          color: "#6CA6F5",
          amount: 2_600,
          days: [10],
          notes: ["Doğalgaz faturası"],
        },
        {
          key: "elektrik",
          name: "Elektrik",
          icon: "elektrik",
          kind: CategoryKind.EXPENSE,
          color: "#6CA6F5",
          amount: 1_900,
          days: [12],
          notes: ["Elektrik faturası"],
        },
        {
          key: "internet",
          name: "İnternet ve telefon",
          icon: "internet",
          kind: CategoryKind.EXPENSE,
          color: "#6CA6F5",
          amount: 1_600,
          days: [8],
          fixed: true,
          notes: ["İnternet ve hat"],
        },
        {
          key: "su",
          name: "Su",
          icon: "su",
          kind: CategoryKind.EXPENSE,
          color: "#6CA6F5",
          amount: 700,
          days: [14],
          notes: ["Su faturası"],
        },
      ],
    },
    {
      key: "ulasim",
      name: "Ulaşım",
      icon: "araba",
      kind: CategoryKind.EXPENSE,
      color: "#5CC8D6",
      amount: 5_200,
      count: 5,
      notes: ["Akaryakıt", "Toplu taşıma kartı", "Akaryakıt", "Otopark", "Akaryakıt"],
      budget: 5_500,
    },
    {
      key: "disarida-yemek",
      name: "Dışarıda yemek",
      icon: "yemek",
      kind: CategoryKind.EXPENSE,
      color: "#E58BC8",
      amount: 4_600,
      count: 5,
      account: "nakit",
      notes: ["Akşam yemeği", "Kahvaltı", "Paket servis", "Kafe", "Akşam yemeği"],
      budget: 5_000,
    },
    {
      key: "diger",
      name: "Diğer",
      icon: "diger",
      kind: CategoryKind.EXPENSE,
      color: "#7D838B",
      amount: 3_500,
      count: 3,
      notes: ["Hediye", "Ev eşyası", "Kuaför"],
    },
    {
      key: "saglik",
      name: "Sağlık",
      icon: "saglik",
      kind: CategoryKind.EXPENSE,
      color: "#F7B9A0",
      amount: 2_500,
      count: 2,
      notes: ["Eczane", "Diş kontrolü"],
      budget: 3_000,
    },
    {
      key: "abonelikler",
      name: "Abonelikler",
      icon: "eglence",
      kind: CategoryKind.EXPENSE,
      color: "#C9CDD3",
      amount: 1_400,
      days: [6, 11, 20],
      fixed: true,
      notes: ["Dizi ve film platformu", "Müzik", "Bulut depolama"],
      budget: 1_400,
    },
  ],
  transfers: [
    // Birikim (tasarım: ₺18.000). Transfer gelir ya da gider sayılmaz; kalan ₺4.500 hesapta durur.
    { from: "vadesiz", to: "birikim", amount: 18_000, day: 6, note: "Aylık birikim" },
    { from: "vadesiz", to: "nakit", amount: 4_500, day: 7, note: "ATM'den nakit" },
  ],
};

const company: WorkspacePlan = {
  name: "Şirket",
  type: WorkspaceType.COMPANY,
  seed: 2026_2,
  accounts: [
    {
      key: "ticari",
      name: "Ticari hesap",
      type: AccountType.BANK,
      openingBalance: 1_250_000,
      color: "#6CA6F5",
    },
    { key: "kasa", name: "Kasa", type: AccountType.CASH, openingBalance: 40_000, color: "#F5C451" },
    {
      key: "kredi-karti",
      name: "Şirket kredi kartı",
      type: AccountType.CREDIT_CARD,
      openingBalance: 0,
      color: "#F47C7C",
    },
  ],
  defaultAccount: "ticari",
  categories: [
    // Gelirler (tasarım: ₺2.750.000)
    {
      key: "urun",
      name: "Ürün satışları",
      icon: "magaza",
      kind: CategoryKind.INCOME,
      color: "#8BEFB5",
      amount: 1_840_000,
      count: 12,
      notes: ["Toptan satış faturası", "Bayi siparişi", "E-ticaret tahsilatı"],
    },
    {
      key: "abonelik",
      name: "Abonelik gelirleri",
      icon: "abonelik",
      kind: CategoryKind.INCOME,
      color: "#3DDC97",
      amount: 620_000,
      count: 8,
      notes: ["Kurumsal paket yenileme", "Yıllık abonelik", "Aylık abonelik tahsilatı"],
    },
    {
      key: "danismanlik",
      name: "Danışmanlık",
      icon: "anlasma",
      kind: CategoryKind.INCOME,
      color: "#1FC488",
      amount: 240_000,
      count: 3,
      notes: ["Kurulum danışmanlığı", "Eğitim hizmeti", "Proje danışmanlığı"],
    },
    {
      key: "faiz",
      name: "Faiz ve diğer",
      icon: "yatirim",
      kind: CategoryKind.INCOME,
      color: "#12A472",
      amount: 50_000,
      days: [1],
      notes: ["Vadeli hesap faizi"],
    },
    // Giderler (tasarım: ₺2.540.000, net kâr ₺210.000)
    {
      key: "personel",
      name: "Personel",
      icon: "ekip",
      kind: CategoryKind.EXPENSE,
      color: "#6CA6F5",
      amount: 1_120_000,
      days: [1],
      fixed: true,
      notes: ["Maaş ödemeleri"],
      budget: 1_120_000,
    },
    {
      key: "tedarik",
      name: "Tedarik",
      icon: "paket",
      kind: CategoryKind.EXPENSE,
      color: "#F2A06B",
      amount: 380_000,
      count: 5,
      notes: [
        "Hammadde alımı",
        "Ambalaj malzemesi",
        "Hammadde alımı",
        "Yedek parça",
        "Hammadde alımı",
      ],
      budget: 400_000,
    },
    {
      key: "vergi",
      name: "Vergi ve SGK",
      icon: "yuzde",
      kind: CategoryKind.EXPENSE,
      color: "#F47C7C",
      amount: 310_000,
      days: [16, 20],
      notes: ["SGK primleri", "KDV ve muhtasar"],
      budget: 310_000,
    },
    {
      key: "pazarlama",
      name: "Pazarlama",
      icon: "reklam",
      kind: CategoryKind.EXPENSE,
      color: "#E58BC8",
      amount: 260_000,
      count: 4,
      account: "kredi-karti",
      notes: ["Dijital reklam", "Fuar standı", "Dijital reklam", "Tanıtım materyali"],
      budget: 240_000,
    },
    {
      key: "kira",
      name: "Kira ve ofis",
      icon: "bina",
      kind: CategoryKind.EXPENSE,
      color: "#F5C451",
      amount: 180_000,
      days: [2, 9],
      fixed: true,
      notes: ["Ofis kirası", "Ofis giderleri"],
      budget: 180_000,
    },
    {
      key: "yazilim",
      name: "Yazılım",
      icon: "bulut",
      kind: CategoryKind.EXPENSE,
      color: "#A78BFA",
      amount: 140_000,
      count: 4,
      account: "kredi-karti",
      notes: ["Bulut sunucu", "Lisans yenileme", "Tasarım araçları", "E-posta ve ofis paketi"],
      budget: 150_000,
    },
    {
      key: "lojistik",
      name: "Lojistik",
      icon: "kargo",
      kind: CategoryKind.EXPENSE,
      color: "#5CC8D6",
      amount: 90_000,
      count: 4,
      notes: ["Kargo", "Nakliye", "Kargo", "Depo"],
      budget: 100_000,
    },
    {
      key: "diger",
      name: "Diğer",
      icon: "diger",
      kind: CategoryKind.EXPENSE,
      color: "#7D838B",
      amount: 60_000,
      count: 3,
      account: "kasa",
      notes: ["Temsil ağırlama", "Kırtasiye", "Bakım onarım"],
    },
  ],
  transfers: [
    { from: "ticari", to: "kredi-karti", amount: 400_000, day: 19, note: "Kart borcu ödemesi" },
    { from: "ticari", to: "kasa", amount: 60_000, day: 3, note: "Kasaya nakit" },
  ],
};

// ---------------------------------------------------------------------------
// Kurulum
// ---------------------------------------------------------------------------

type TransactionRow = {
  workspaceId: string;
  type: TransactionType;
  amount: string;
  date: Date;
  accountId: string;
  toAccountId?: string;
  categoryId?: string;
  note?: string;
  createdById: string;
};

async function seedWorkspace(db: PrismaClient, plan: WorkspacePlan, userId: string) {
  const random = createRandom(plan.seed);

  const workspace = await db.workspace.create({
    data: {
      name: plan.name,
      type: plan.type,
      memberships: { create: { userId, role: MemberRole.OWNER } },
    },
  });

  const accounts = await db.financeAccount.createManyAndReturn({
    data: plan.accounts.map((a) => ({
      workspaceId: workspace.id,
      name: a.name,
      type: a.type,
      openingBalance: toDecimal(toKurus(a.openingBalance)),
      color: a.color,
    })),
  });
  const accountId = (key: AccountKey) => {
    const index = plan.accounts.findIndex((a) => a.key === key);
    if (index < 0) throw new Error(`Bilinmeyen hesap: ${key}`);
    return accounts[index].id;
  };

  // Üst kategoriler, ardından alt kategoriler
  const parents = await db.category.createManyAndReturn({
    data: plan.categories.map((c, i) => ({
      workspaceId: workspace.id,
      name: c.name,
      icon: c.icon,
      kind: c.kind,
      color: c.color,
      sortOrder: i,
    })),
  });
  const categoryIds = new Map<string, string>();
  plan.categories.forEach((c, i) => categoryIds.set(c.key, parents[i].id));

  for (const [i, parent] of plan.categories.entries()) {
    if (!parent.children) continue;
    const children = await db.category.createManyAndReturn({
      data: parent.children.map((c, j) => ({
        workspaceId: workspace.id,
        parentId: parents[i].id,
        name: c.name,
        icon: c.icon,
        kind: c.kind,
        color: c.color,
        sortOrder: j,
      })),
    });
    parent.children.forEach((c, j) => categoryIds.set(c.key, children[j].id));
  }

  // İşlemler
  const rows: TransactionRow[] = [];
  const leaves = plan.categories.flatMap((c) => c.children ?? [c]);
  const parentOf = new Map(
    plan.categories.flatMap((p) => (p.children ?? []).map((c) => [c.key, p])),
  );

  for (const { year, month } of MONTHS) {
    const isCurrent = year === 2026 && month === 12;

    for (const leaf of leaves) {
      if (leaf.amount === undefined) continue;
      const fixed = leaf.fixed ?? parentOf.get(leaf.key)?.fixed;
      const monthly = isCurrent || fixed ? leaf.amount : vary(leaf.amount, random);
      const days = leaf.days ?? spreadDays(leaf.count ?? 1, year, month, random);
      const roundTo = monthly >= 100_000 ? 100_00 : monthly >= 10_000 ? 10_00 : 1_00;
      // Market ve yemek gibi küçük harcamalarda kuruşlu tutarlar daha gerçekçi
      const amounts = split(
        toKurus(monthly),
        days.length,
        random,
        leaf.count && monthly < 20_000 ? 5 : roundTo,
      );
      const type =
        leaf.kind === CategoryKind.INCOME ? TransactionType.INCOME : TransactionType.EXPENSE;

      days.forEach((d, i) => {
        rows.push({
          workspaceId: workspace.id,
          type,
          amount: toDecimal(amounts[i]),
          date: day(year, month, Math.min(d, lastDay(year, month))),
          accountId: accountId(leaf.account ?? plan.defaultAccount),
          categoryId: categoryIds.get(leaf.key),
          note: leaf.notes?.[i % leaf.notes.length],
          createdById: userId,
        });
      });
    }

    for (const t of plan.transfers) {
      rows.push({
        workspaceId: workspace.id,
        type: TransactionType.TRANSFER,
        amount: toDecimal(toKurus(t.amount)),
        date: day(year, month, t.day),
        accountId: accountId(t.from),
        toAccountId: accountId(t.to),
        note: t.note,
        createdById: userId,
      });
    }
  }

  rows.sort((a, b) => a.date.getTime() - b.date.getTime());
  await db.transaction.createMany({ data: rows });

  // Bütçeler: son iki ay için
  const budgets = MONTHS.slice(-2).flatMap(({ year, month }) =>
    plan.categories
      .filter((c) => c.budget !== undefined)
      .map((c) => ({
        workspaceId: workspace.id,
        categoryId: categoryIds.get(c.key)!,
        month: day(year, month, 1),
        amount: toDecimal(toKurus(c.budget!)),
      })),
  );
  await db.budget.createMany({ data: budgets });

  return { name: plan.name, transactions: rows.length, budgets: budgets.length };
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL tanımlı değil. .env.local dosyasını kontrol et.");
  }
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

  try {
    // Önceki demo verisini temizle (yalnızca demo kullanıcısının sahibi olduğu alanlar)
    const existing = await db.user.findUnique({ where: { email: DEMO_EMAIL } });
    if (existing) {
      const owned = await db.workspace.findMany({
        where: { memberships: { some: { userId: existing.id, role: MemberRole.OWNER } } },
        select: { id: true },
      });
      const ids = owned.map((w) => w.id);
      // İşlemler hesaplara "Restrict" ile bağlı olduğu için önce onlar silinir
      await db.transaction.deleteMany({ where: { workspaceId: { in: ids } } });
      await db.workspace.deleteMany({ where: { id: { in: ids } } });
    }

    const user = await db.user.upsert({
      where: { email: DEMO_EMAIL },
      update: { name: "Demo Kullanıcı", emailVerified: true },
      create: { email: DEMO_EMAIL, name: "Demo Kullanıcı", emailVerified: true },
    });

    // E-posta/şifre girişi: Better Auth şifreyi "credential" hesabında, kendi scrypt özetiyle tutar
    const password = await hashPassword(DEMO_PASSWORD);
    await db.account.upsert({
      where: { providerId_accountId: { providerId: "credential", accountId: user.id } },
      update: { password },
      create: { userId: user.id, providerId: "credential", accountId: user.id, password },
    });

    for (const plan of [family, company]) {
      const result = await seedWorkspace(db, plan, user.id);
      console.log(`✓ ${result.name}: ${result.transactions} işlem, ${result.budgets} bütçe`);
    }
    console.log(`Örnek veri hazır. Giriş: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("Seed başarısız:", error);
  process.exit(1);
});
