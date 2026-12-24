import { redirect } from "next/navigation";
import { vi } from "vitest";

/** Testte isteği kimin, hangi alan etkinken yaptığı */
export const request: { userId: string | null; workspaceId: string | null } = {
  userId: null,
  workspaceId: null,
};

/** workspaces.ts içindeki ad; oradan alınırsa sahte modüller yüklenirken döngü oluşur */
const ACTIVE_WORKSPACE_COOKIE = "akce-alan";

/**
 * Server action testleri için Next.js'in isteğe bağlı parçalarının yerine geçenler. Yetki, alan
 * seçimi ve veritabanı gerçektir. vi.mock çağrıları test dosyasında durmalıdır:
 *
 * vi.mock("next/cache", async () => (await import("@/test/request")).cacheMock);
 * vi.mock("next/headers", async () => (await import("@/test/request")).headersMock);
 * vi.mock("@/lib/session", async () => (await import("@/test/request")).sessionMock);
 */
export const cacheMock = { refresh: vi.fn() };

export const headersMock = {
  cookies: async () => ({
    get: (name: string) =>
      name === ACTIVE_WORKSPACE_COOKIE && request.workspaceId
        ? { name, value: request.workspaceId }
        : undefined,
  }),
};

export const sessionMock = {
  requireSession: async () => {
    if (!request.userId) redirect("/giris");
    return { user: { id: request.userId } };
  },
};
