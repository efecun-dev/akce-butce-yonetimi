"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { addEntry, type EntryFormState } from "@/app/actions/transactions";
import { accountTypeIcon } from "@/components/accounts/account-type-icon";
import { FormAlert } from "@/components/auth/form-alert";
import { CategoryIcon } from "@/components/categories/category-icon";
import { Button, Checkbox, DatePicker, Input, Segmented, Select, useToast } from "@/components/ui";
import { todayKey } from "@/lib/calendar";
import { formatMoney, parseMoney } from "@/lib/format";
import {
  entryTypeInfo,
  entryTypes,
  maxDate,
  MIN_DATE,
  NOTE_MAX,
  type EntryType,
} from "@/lib/transaction-schema";
import type { EntryFormData } from "@/lib/transactions";

const typeOptions = entryTypes.map((value) => ({ value, label: entryTypeInfo[value].label }));

type EntryFormProps = { data: EntryFormData; onDone: () => void };

/** Gelir ve gider ekleme formu. Tutar ve kategori dışında her alan dolu açılır. */
export function EntryForm({ data, onDone }: EntryFormProps) {
  const toast = useToast();
  const amountRef = useRef<HTMLInputElement>(null);
  const [type, setType] = useState<EntryType>("EXPENSE");
  const [amount, setAmount] = useState("");
  // Türler arasında gidip gelince önceki seçim kaybolmasın
  const [categoryIds, setCategoryIds] = useState<Record<EntryType, string>>({
    EXPENSE: "",
    INCOME: "",
  });
  const [accountId, setAccountId] = useState(data.defaultAccountId ?? "");
  const [date, setDate] = useState(todayKey);
  const [note, setNote] = useState("");
  const [addAnother, setAddAnother] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);

  const categories = data.categories[type];
  const categoryId = categoryIds[type];

  const [state, formAction, pending] = useActionState<EntryFormState, FormData>(
    async (prev, formData) => {
      const next = await addEntry(prev, formData);
      if (!next.ok) {
        setSaved(null);
        return next;
      }
      const category = categories.find((c) => c.id === categoryId);
      const message = `${formatMoney(parseMoney(amount) ?? 0)} ${entryTypeInfo[type].label.toLocaleLowerCase("tr-TR")} kaydedildi: ${category?.name}`;
      if (addAnother) {
        // Tür, kategori, hesap ve tarih kalır; aynı türden fişler peş peşe girilir
        setSaved(message);
        setAmount("");
        setNote("");
        amountRef.current?.focus();
      } else {
        toast(message);
        onDone();
      }
      return next;
    },
    {},
  );
  const errors = state.errors;

  return (
    <form action={formAction} className="flex flex-col gap-3.5">
      <FormAlert message={errors?.form ?? null} />

      <Segmented
        name="type"
        label="Tür"
        value={type}
        onValueChange={setType}
        options={typeOptions}
        error={errors?.type}
      />
      <Input
        ref={amountRef}
        id="entry-amount"
        name="amount"
        label="Tutar (₺)"
        data-autofocus
        placeholder="0,00"
        inputMode="decimal"
        autoComplete="off"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        // Yazılanın nasıl anlaşıldığı görünsün: "1250.5" → "1.250,50"
        onBlur={() => setAmount((text) => formatAmountText(text))}
        error={errors?.amount}
        inputClassName="h-control-lg text-base font-semibold tabular-nums"
      />
      {categories.length > 0 ? (
        <Select
          id="entry-category"
          name="categoryId"
          label="Kategori"
          placeholder="Kategori seç"
          value={categoryId}
          onValueChange={(id) => setCategoryIds((prev) => ({ ...prev, [type]: id }))}
          options={categories.map((c) => ({
            value: c.id,
            label: c.name,
            parentLabel: c.parentName ?? undefined,
            icon: <CategoryIcon name={c.icon} size={16} color={c.color} />,
          }))}
          error={errors?.categoryId}
        />
      ) : (
        <p className="text-muted text-sm">
          Bu türde kategori yok. Önce{" "}
          <Link href="/kategoriler" onClick={onDone} className="text-primary font-medium">
            Kategoriler
          </Link>{" "}
          sayfasından eklenmeli.
        </p>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Select
          id="entry-account"
          name="accountId"
          label="Hesap"
          value={accountId}
          onValueChange={setAccountId}
          options={data.accounts.map((a) => {
            const Icon = accountTypeIcon[a.type];
            return {
              value: a.id,
              label: a.name,
              icon: <Icon width={16} height={16} className="text-muted shrink-0" />,
            };
          })}
          error={errors?.accountId}
          className="min-w-0"
        />
        <DatePicker
          id="entry-date"
          name="date"
          label="Tarih"
          value={date}
          onValueChange={setDate}
          min={MIN_DATE}
          max={maxDate()}
          error={errors?.date}
          className="min-w-0"
        />
      </div>
      {date > todayKey() && (
        <p className="text-muted -mt-1.5 text-xs">
          İleri tarihli işlem hesap bakiyesine hemen yansır.
        </p>
      )}
      <Input
        id="entry-note"
        name="note"
        label="Açıklama (isteğe bağlı)"
        placeholder={type === "EXPENSE" ? "Örneğin: haftalık alışveriş" : "Örneğin: aralık maaşı"}
        maxLength={NOTE_MAX}
        autoComplete="off"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        error={errors?.note}
      />

      <p role="status" className="text-income text-sm empty:hidden">
        {saved}
      </p>
      <div className="mt-1 flex items-center justify-end gap-2">
        <Checkbox
          label="Peş peşe ekle"
          checked={addAnother}
          onCheckedChange={setAddAnother}
          className="mr-auto"
        />
        <Button variant="ghost" onClick={onDone}>
          {saved ? "Kapat" : "Vazgeç"}
        </Button>
        <Button type="submit" disabled={pending || categories.length === 0}>
          {pending ? "Kaydediliyor…" : "Kaydet"}
        </Button>
      </div>
    </form>
  );
}

/** Anlaşılan tutarı Türkçe biçimde yazar; anlaşılmayanı olduğu gibi bırakır */
function formatAmountText(text: string) {
  const value = parseMoney(text);
  if (value === null) return text;
  return new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}
