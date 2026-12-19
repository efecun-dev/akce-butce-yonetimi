import { connection, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

/** Uygulama ve veritabanı sağlık kontrolü: GET /api/saglik */
export async function GET() {
  await connection(); // her istekte çalışsın, derlemede önceden üretilmesin
  try {
    await getDb().$queryRaw`SELECT 1`;
    return NextResponse.json({ durum: "ok", veritabani: "ok" });
  } catch (error) {
    console.error("Sağlık kontrolü: veritabanına ulaşılamadı", error);
    return NextResponse.json({ durum: "hata", veritabani: "ulaşılamıyor" }, { status: 503 });
  }
}
