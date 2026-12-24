"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { addEntry, editEntry, type EntryFormState } from "@/app/actions/transactions";
import { accountTypeIcon } from "@/components/accounts/account-type-icon";
import { FormAlert } from "@/components/auth/form-alert";
import { CategoryIcon } from "@/components/categories/category-icon";
import { Button, Checkbox, DatePicker, Input, Segmented, Select, useToast } from "@/components/ui";
import { todayKey } from "@/lib/calendar";
import { cn } from "@/lib/cn";
import { formatMoney, parseMoney } from "@/lib/format";
import {
  entryTypeInfo,
  entryTypes,
  maxDate,
  MIN_DATE,
  NOTE_MAX,
  type EntryType,
} from "@/lib/transaction-schema";
import type { TransactionSummary } from "@/lib/transaction-list";
import type { EntryFormData } from "@/lib/transactions";
import { DeleteConfirm } from "./delete-confirm";
import { TransferAccounts } from "./transfer-accounts";

const typeOptions = entryTypes.map((value) => ({ value, label: entryTypeInfo[value].label }));

const notePlaceholders: Record<EntryType, string> = {
  EXPENSE: "Örneğin: haftalık alışveriş",
  INCOME: "Örneğin: aralık maaşı",
  TRANSFER: "Örneğin: kart borcu ödemesi",
};

type EntryFormProps = {
  data: EntryFormData;
  /** Verilirse form bu işlemi düzenler, verilmezse yeni işlem ekler */
  entry?: TransactionSummary;
  onDone: () => void;
};

/** Gelir, gider ve transfer formu. Eklerken tutar ve kategori dışında her alan dolu açılır. */
export function EntryForm({ data, entry, onDone }: EntryFormProps) {
  const toast = useToast();
  const amountRef = useRef<HTMLInputElement>(null);
  const [type, setType] = useState<EntryType>(entry?.type ?? "EXPENSE");
  const [amount, setAmount] = useState(entry ? formatAmountText(entry.amount) : "");
  // Türler arasında gidip gelince önceki seçim kaybolmasın
  const [categoryIds, setCategoryIds] = useState({
    EXPENSE: "",
    INCOME: "",
    ...(entry?.category && { [entry.type]: entry.category.id }),
  });
  const [accountId, setAccountId] = useState(entry?.accountId ?? data.defaultAccountId ?? "");
  const [chosenToId, setChosenToId] = useState(entry?.toAccountId ?? "");
  const [date, setDate] = useState(() => entry?.date ?? todayKey());
  const [note, setNote] = useState(entry?.note ?? "");
  const [addAnother, setAddAnother] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  const isTransfer = type === "TRANSFER";
  const categories = isTransfer ? [] : data.categories[type];
  const category = isTransfer ? undefined : categories.find((c) => c.id === categoryIds[type]);

  const account = data.accounts.find((a) => a.id === accountId);
  const otherAccounts = data.accounts.filter((a) => a.id !== accountId);
  const toAccount =
    otherAccounts.find((a) => a.id === chosenToId) ??
    // Yalnızca iki hesap varsa para öbürüne gidiyordur
    (otherAccounts.length === 1 ? otherAccounts[0] : undefined);
  const accountOptions = data.accounts.map((a) => {
    const Icon = accountTypeIcon[a.type];
    return {
      value: a.id,
      label: a.name,
      icon: <Icon width={16} height={16} className="text-muted shrink-0" />,
    };
  });

  const [state, formAction, pending] = useActionState<EntryFormState, FormData>(
    async (prev, formData) => {
      const next = await (entry ? editEntry(entry.id, prev, formData) : addEntry(prev, formData));
      if (!next.ok) {
        setSaved(null);
        return next;
      }
      if (entry) {
        toast("Değişiklikler kaydedildi");
        onDone();
        return next;
      }
      const detail = isTransfer ? `${account?.name} → ${toAccount?.name}` : category?.name;
      const message = `${formatMoney(parseMoney(amount) ?? 0)} ${entryTypeInfo[type].label.toLocaleLowerCase("tr-TR")} kaydedildi: ${detail}`;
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
  const canSave = isTransfer ? data.accounts.length > 1 : categories.length > 0;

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
        // Düzenlerken çoğu zaman yalnızca bakılır; telefonda klavye açılmasın
        data-autofocus={entry ? undefined : true}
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
      {isTransfer && data.accounts.length > 1 && (
        <TransferAccounts
          options={accountOptions}
          fromId={accountId}
          toId={toAccount?.id ?? ""}
          onChange={(fromId, toId) => {
            setAccountId(fromId);
            setChosenToId(toId);
          }}
          isCardPayment={toAccount?.type === "CREDIT_CARD"}
          errors={{ from: errors?.accountId, to: errors?.toAccountId }}
        />
      )}
      {isTransfer && data.accounts.length <= 1 && (
        <MissingSetup
          text="Transfer için iki hesap gerekir. İkincisi"
          href="/hesaplar"
          onLeave={onDone}
        >
          Hesaplar
        </MissingSetup>
      )}
      {!isTransfer && categories.length > 0 && (
        <Select
          id="entry-category"
          name="categoryId"
          label="Kategori"
          placeholder="Kategori seç"
          value={category?.id ?? ""}
          onValueChange={(id) => setCategoryIds((prev) => ({ ...prev, [type]: id }))}
          options={categories.map((c) => ({
            value: c.id,
            label: c.name,
            parentLabel: c.parentName ?? undefined,
            icon: <CategoryIcon name={c.icon} size={16} color={c.color} />,
          }))}
          error={errors?.categoryId}
        />
      )}
      {!isTransfer && categories.length === 0 && (
        <MissingSetup text="Bu türde kategori yok. Önce" href="/kategoriler" onLeave={onDone}>
          Kategoriler
        </MissingSetup>
      )}
      <div className={cn("grid gap-3", !isTransfer && "grid-cols-2")}>
        {!isTransfer && (
          <Select
            id="entry-account"
            name="accountId"
            label="Hesap"
            value={accountId}
            onValueChange={setAccountId}
            options={accountOptions}
            error={errors?.accountId}
            className="min-w-0"
          />
        )}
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
        placeholder={notePlaceholders[type]}
        maxLength={NOTE_MAX}
        autoComplete="off"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        error={errors?.note}
      />

      <p role="status" className="text-income text-sm empty:hidden">
        {saved}
      </p>
      {entry && confirming ? (
        <DeleteConfirm id={entry.id} onCancel={() => setConfirming(false)} onDone={onDone} />
      ) : (
        <div className="mt-1 flex items-center justify-end gap-2">
          {entry ? (
            <Button
              variant="ghost"
              onClick={() => setConfirming(true)}
              className="text-error mr-auto"
            >
              Sil
            </Button>
          ) : (
            <Checkbox
              label="Peş peşe ekle"
              checked={addAnother}
              onCheckedChange={setAddAnother}
              className="mr-auto"
            />
          )}
          <Button variant="ghost" onClick={onDone}>
            {saved ? "Kapat" : "Vazgeç"}
          </Button>
          <Button type="submit" disabled={pending || !canSave}>
            {pending ? "Kaydediliyor…" : "Kaydet"}
          </Button>
        </div>
      )}
    </form>
  );
}

/** Formun çalışması için eksik olan tanımın sayfasına yönlendirir */
function MissingSetup({
  text,
  href,
  onLeave,
  children,
}: {
  text: string;
  href: "/hesaplar" | "/kategoriler";
  onLeave: () => void;
  children: string;
}) {
  return (
    <p className="text-muted text-sm">
      {text}{" "}
      <Link href={href} onClick={onLeave} className="text-primary font-medium">
        {children}
      </Link>{" "}
      sayfasından eklenmeli.
    </p>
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
