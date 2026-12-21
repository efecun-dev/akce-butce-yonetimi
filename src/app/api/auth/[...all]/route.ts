import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";

// Better Auth uç noktaları: /api/auth/sign-up/email, /api/auth/sign-in/email, /api/auth/get-session …
// Örnek ilk istekte kurulur (bkz. getAuth)
export async function GET(request: Request) {
  return toNextJsHandler(getAuth()).GET(request);
}

export async function POST(request: Request) {
  return toNextJsHandler(getAuth()).POST(request);
}
