import { z } from "zod";

export const workspaceTypes = ["FAMILY", "COMPANY"] as const;

/** Çalışma alanı türlerinin arayüzdeki adları ve önerilen alan adları */
export const workspaceTypeInfo = {
  FAMILY: {
    label: "Aile",
    description: "Evin gelirleri, faturalar, market ve birikim",
    suggestedName: "Ev bütçesi",
  },
  COMPANY: {
    label: "Şirket",
    description: "Satışlar, personel, tedarik ve vergiler",
    suggestedName: "Şirket",
  },
} as const;

export const createWorkspaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Ad en az 2 karakter olmalı.")
    .max(60, "Ad en fazla 60 karakter olabilir."),
  type: z.enum(workspaceTypes, { error: "Bir tür seç." }),
});

export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;
