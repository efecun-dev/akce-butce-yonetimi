/**
 * Çalışma alanı rolleri ve yetkileri. Hem sunucuda (kontroller) hem istemcide (arayüzü
 * gizleme/kilitleme) kullanılır; asıl koruma her zaman sunucudaki kontroldür.
 */

export const memberRoles = ["OWNER", "ADMIN", "MEMBER", "VIEWER"] as const;
export type Role = (typeof memberRoles)[number];

export const roleInfo: Record<Role, { label: string; description: string }> = {
  OWNER: {
    label: "Sahip",
    description: "Her şeyi yönetir ve başka üyeleri de sahip yapabilir.",
  },
  ADMIN: {
    label: "Yönetici",
    description: "Alanın adını, bütçeleri ve üye/izleyici rollerini yönetir.",
  },
  MEMBER: { label: "Üye", description: "Gelir, gider ve transfer ekler, düzenler." },
  VIEWER: { label: "İzleyici", description: "Yalnızca görüntüler, değişiklik yapamaz." },
};

/** Büyük sayı = daha geniş yetki */
const rank: Record<Role, number> = { OWNER: 4, ADMIN: 3, MEMBER: 2, VIEWER: 1 };

export const permissions = {
  /** Panoları, işlemleri ve raporları görmek */
  "workspace:read": ["OWNER", "ADMIN", "MEMBER", "VIEWER"],
  /** Alanın adını ve para birimini değiştirmek */
  "workspace:update": ["OWNER", "ADMIN"],
  /** Alanı tamamen silmek */
  "workspace:delete": ["OWNER"],
  /** Üyelerin rolünü değiştirmek, üyeyi çıkarmak, davet göndermek */
  "members:manage": ["OWNER", "ADMIN"],
  /** İşlem eklemek, düzenlemek, silmek */
  "transactions:write": ["OWNER", "ADMIN", "MEMBER"],
  /** Hesap, kategori ve bütçe tanımlamak */
  "settings:write": ["OWNER", "ADMIN"],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof permissions;

export function can(role: Role, permission: Permission): boolean {
  return (permissions[permission] as readonly Role[]).includes(role);
}

/**
 * Bir kişinin başka bir üyeyi yönetip yönetemeyeceği (rol değiştirme, çıkarma).
 * Sahip herkesi yönetir; yönetici yalnızca kendinden alt roldekileri. Kimse kendini buradan yönetemez
 * (kendi rolünü bırakmak için "alandan ayrıl" kullanılır).
 */
export function canManageMember(actor: Role, target: Role, isSelf: boolean): boolean {
  if (isSelf || !can(actor, "members:manage")) return false;
  return actor === "OWNER" || rank[target] < rank[actor];
}

/** Kişinin başkasına verebileceği roller */
export function assignableRoles(actor: Role): Role[] {
  if (!can(actor, "members:manage")) return [];
  return memberRoles.filter((r) => actor === "OWNER" || rank[r] < rank[actor]);
}

/** Rol değişikliği geçerli mi? Son sahibin rolü düşürülemez. */
export function canChangeRole(input: {
  actor: Role;
  target: Role;
  next: Role;
  isSelf: boolean;
  ownerCount: number;
}): boolean {
  const { actor, target, next, isSelf, ownerCount } = input;
  if (!canManageMember(actor, target, isSelf)) return false;
  if (!assignableRoles(actor).includes(next)) return false;
  if (target === "OWNER" && next !== "OWNER" && ownerCount <= 1) return false;
  return true;
}
