"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import {
  addEntry,
  editEntry,
  editRecurring,
  removeRecurring,
  removeTransaction,
  type EntryFormState,
} from "@/app/actions/transactions";
import { accountTypeIcon } from "@/components/accounts/account-type-icon";
import { FormAlert } from "@/components/auth/form-alert";
import { CategoryIcon } from "@/components/categories/category-icon";
import { Button, Checkbox, DatePicker, Input, Segmented, Select, useToast } from "@/components/ui";
import { todayKey, type DateKey } from "@/lib/calendar";
import { cn } from "@/lib/cn";
import { formatMoney, parseMoney } from "@/lib/format";
import { frequencyInfo, type Frequency } from "@/lib/recurrence";
import type { RecurringSummary } from "@/lib/recurring";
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
import { RepeatFields } from "./repeat-fields";
import { TransferAccounts } from "./transfer-accounts";

const typeOptions = entryTypes.map((value) => ({ value, label: entryTypeInfo[value].label }));

const notePlaceholders: Record<EntryType, string> = {
  EXPENSE: "Örneğin: haftalık alışveriş",
  INCOME: "Örneğin: aralık maaşı",
  TRANSFER: "Örneğin: kart borcu ödemesi",
};

const entryDeletion = {
  question: "Bu işlem silinsin mi?",
  description: "Geri alınamaz; hesap bakiyesi yeniden hesaplanır.",
  doneMessage: "İşlem silindi",
};
const ruleDeletion = {
  question: "Bu tekrar silinsin mi?",
  description: "Yeni işlem eklenmez; şimdiye kadar eklenenler listede kalır.",
  doneMessage: "Tekrar silindi",
};

const minDay = (a: DateKey, b: DateKey) => (a < b ? a : b);

type EntryFormProps = {
  data: EntryFormData;
  /** Verilirse form bu işlemi düzenler, verilmezse yeni işlem ekler */
  entry?: TransactionSummary;
  /** Verilirse form bu tekrarlayan işlemi düzenler */
  rule?: RecurringSummary;
  onDone: () => void;
};

/** Gelir, gider ve transfer formu. Eklerken tutar ve kategori dışında her alan dolu açılır. */
export function EntryForm({ data, entry, rule, onDone }: EntryFormProps) {
  const toast = useToast();
  /** Düzenlenen kayıt; eklerken yok */
  const initial = entry ?? rule;
  const amountRef = useRef<HTMLInputElement>(null);
  const [type, setType] = useState<EntryType>(initial?.type ?? "EXPENSE");
  const [amount, setAmount] = useState(initial ? formatAmountText(initial.amount) : "");
  // Türler arasında gidip gelince önceki seçim kaybolmasın
  const [categoryIds, setCategoryIds] = useState({
    EXPENSE: "",
    INCOME: "",
    ...(initial?.category && { [initial.type]: initial.category.id }),
  });
  const [accountId, setAccountId] = useState(initial?.accountId ?? data.defaultAccountId ?? "");
  const [chosenToId, setChosenToId] = useState(initial?.toAccountId ?? "");
  const [date, setDate] = useState(() => initial?.date ?? todayKey());
  const [note, setNote] = useState(initial?.note ?? "");
  const [frequency, setFrequency] = useState<Frequency | "">(rule?.frequency ?? "");
  const [endDate, setEndDate] = useState(rule?.endDate ?? null);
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
      const next = await (rule
        ? editRecurring(rule.id, prev, formData)
        : entry
          ? editEntry(entry.id, prev, formData)
          : addEntry(prev, formData));
      if (!next.ok) {
        setSaved(null);
        return next;
      }
      if (initial) {
        toast("Değişiklikler kaydedildi");
        onDone();
        return next;
      }
      const detail = isTransfer ? `${account?.name} → ${toAccount?.name}` : category?.name;
      const message = `${formatMoney(parseMoney(amount) ?? 0)} ${entryTypeInfo[type].label.toLocaleLowerCase("tr-TR")} kaydedildi: ${detail}${frequency && `, ${frequencyInfo[frequency].label.toLocaleLowerCase("tr-TR")}`}`;
      if (addAnother) {
        // Tür, kategori, hesap ve tarih kalır; aynı türden fişler peş peşe girilir
        setSaved(message);
        setAmount("");
        setNote("");
        setFrequency("");
        setEndDate(null);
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
        data-autofocus={initial ? undefined : true}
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
          label={rule ? "Sonraki tarih" : "Tarih"}
          value={date}
          onValueChange={setDate}
          min={rule ? minDay(rule.date, todayKey()) : MIN_DATE}
          max={maxDate()}
          error={errors?.date}
          className="min-w-0"
        />
      </div>
      {date > todayKey() && !frequency && (
        <p className="text-muted -mt-1.5 text-xs">
          İleri tarihli işlem hesap bakiyesine hemen yansır.
        </p>
      )}
      {!entry && (
        <RepeatFields
          date={date}
          frequency={frequency}
          onFrequencyChange={setFrequency}
          endDate={endDate}
          onEndDateChange={setEndDate}
          isEditing={rule !== undefined}
          errors={{ frequency: errors?.frequency, endDate: errors?.endDate }}
        />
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
      {initial && confirming ? (
        <DeleteConfirm
          {...(rule ? ruleDeletion : entryDeletion)}
          onDelete={() => (rule ? removeRecurring(rule.id) : removeTransaction(initial.id))}
          onCancel={() => setConfirming(false)}
          onDone={onDone}
        />
      ) : (
        <div className="mt-1 flex items-center justify-end gap-2">
          {initial ? (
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
