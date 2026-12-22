import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { PrismaPGlite } from "pglite-prisma-adapter";
import { afterAll, beforeAll } from "vitest";
import { PrismaClient } from "@/generated/prisma/client";

const MIGRATIONS = join(process.cwd(), "prisma", "migrations");

/**
 * Test dosyası için bellekte çalışan gerçek bir PostgreSQL açar (PGlite, Docker gerekmez) ve
 * prisma/migrations altındaki tüm migration'ları uygular. Asıl veritabanına hiç bağlanmaz.
 *
 * getDb() istemciyi globalThis.akcePrisma'da tuttuğu için, test edilen kod da bu veritabanını kullanır.
 */
export function setupTestDb() {
  const holder = globalThis as unknown as { akcePrisma?: PrismaClient };
  let server: PGlite;

  beforeAll(async () => {
    server = new PGlite();
    for (const entry of readdirSync(MIGRATIONS, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name)
      .sort()) {
      await server.exec(readFileSync(join(MIGRATIONS, entry, "migration.sql"), "utf8"));
    }
    holder.akcePrisma = new PrismaClient({ adapter: new PrismaPGlite(server) });
  }, 60_000);

  afterAll(async () => {
    await holder.akcePrisma?.$disconnect();
    holder.akcePrisma = undefined;
    if (!server.closed) await server.close();
  });
}
