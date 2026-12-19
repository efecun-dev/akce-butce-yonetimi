import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

// Geliştirmede her kod yenilemesinde yeni bağlantı havuzu açılmaması için istemci global'de tutulur
const globalForPrisma = globalThis as unknown as { akcePrisma?: PrismaClient };

function createClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL tanımlı değil. .env.example dosyasını .env.local olarak kopyalayıp doldur.",
    );
  }
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

/** Paylaşılan Prisma istemcisi. Yalnızca sunucu tarafında kullanılır. */
export function getDb(): PrismaClient {
  if (!globalForPrisma.akcePrisma) {
    globalForPrisma.akcePrisma = createClient();
  }
  return globalForPrisma.akcePrisma;
}
