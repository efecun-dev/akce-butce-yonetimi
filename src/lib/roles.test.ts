import { describe, expect, it } from "vitest";
import { assignableRoles, can, canChangeRole, canManageMember, memberRoles } from "./roles";

describe("can", () => {
  it("herkes görüntüleyebilir", () => {
    for (const role of memberRoles) expect(can(role, "workspace:read")).toBe(true);
  });

  it("izleyici işlem ekleyemez, üye ekleyebilir", () => {
    expect(can("VIEWER", "transactions:write")).toBe(false);
    expect(can("MEMBER", "transactions:write")).toBe(true);
  });

  it("alanı yalnızca sahip silebilir", () => {
    expect(memberRoles.filter((r) => can(r, "workspace:delete"))).toEqual(["OWNER"]);
  });

  it("üyeleri sahip ve yönetici yönetir", () => {
    expect(memberRoles.filter((r) => can(r, "members:manage"))).toEqual(["OWNER", "ADMIN"]);
  });
});

describe("canManageMember", () => {
  it("sahip diğer sahipleri de yönetir", () => {
    expect(canManageMember("OWNER", "OWNER", false)).toBe(true);
  });

  it("yönetici sahibe ve diğer yöneticilere dokunamaz", () => {
    expect(canManageMember("ADMIN", "OWNER", false)).toBe(false);
    expect(canManageMember("ADMIN", "ADMIN", false)).toBe(false);
    expect(canManageMember("ADMIN", "MEMBER", false)).toBe(true);
    expect(canManageMember("ADMIN", "VIEWER", false)).toBe(true);
  });

  it("üye ve izleyici kimseyi yönetemez", () => {
    expect(canManageMember("MEMBER", "VIEWER", false)).toBe(false);
    expect(canManageMember("VIEWER", "VIEWER", false)).toBe(false);
  });

  it("kimse kendini yönetemez", () => {
    expect(canManageMember("OWNER", "OWNER", true)).toBe(false);
  });
});

describe("assignableRoles", () => {
  it("sahip her rolü verebilir, yönetici yalnızca alt rolleri", () => {
    expect(assignableRoles("OWNER")).toEqual(["OWNER", "ADMIN", "MEMBER", "VIEWER"]);
    expect(assignableRoles("ADMIN")).toEqual(["MEMBER", "VIEWER"]);
    expect(assignableRoles("MEMBER")).toEqual([]);
  });
});

describe("canChangeRole", () => {
  const base = { isSelf: false, ownerCount: 2 };

  it("yönetici üyeyi izleyici yapabilir ama yönetici yapamaz", () => {
    expect(canChangeRole({ ...base, actor: "ADMIN", target: "MEMBER", next: "VIEWER" })).toBe(true);
    expect(canChangeRole({ ...base, actor: "ADMIN", target: "MEMBER", next: "ADMIN" })).toBe(false);
  });

  it("son sahibin rolü düşürülemez", () => {
    const change = { actor: "OWNER", target: "OWNER", next: "ADMIN", isSelf: false } as const;
    expect(canChangeRole({ ...change, ownerCount: 1 })).toBe(false);
    expect(canChangeRole({ ...change, ownerCount: 2 })).toBe(true);
  });
});
