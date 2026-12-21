import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Next.js ile aynı sırayla: önce .env.local, sonra .env
config({ path: [".env.local", ".env"], quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    // npm run db:seed ile çalışan örnek veri betiği
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Migration'lar havuzun "transaction" modunda çalışmaz; varsa doğrudan/oturum bağlantısı kullanılır
    url: process.env.DIRECT_URL || process.env.DATABASE_URL,
  },
});
