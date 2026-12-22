"use client";

import { useActionState, useState } from "react";
import { saveAccount, type AccountFormState } from "@/app/actions/accounts";
import { FormAlert } from "@/components/auth/form-alert";
import { Button, ColorPicker, Input, Select } from "@/components/ui";
import { accountTypeInfo, accountTypes, type AccountTypeValue } from "@/lib/account-schema";
import type { AccountSummary } from "@/lib/accounts";
import { colorPalette } from "@/lib/palette";
import { accountTypeIcon } from "./account-type-icon";

const typeOptions = accountTypes.map((value) => {
  const Icon = accountTypeIcon[value];
  return {
    value,
    label: accountTypeInfo[value].label,
    description: accountTypeInfo[value].description,
    icon: <Icon width={16} height={16} className="text-muted shrink-0" />,
  };
});

/** "-3000.00" → "3.000", "12450.75" → "12.450,75": tutar kutusuna yazılacak metin */
function toInputText(value: number) {
  return new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function initialAmount(account?: AccountSummary) {
  if (!account) return "";
  const value = Number(account.openingBalance);
  return toInputText(account.type === "CREDIT_CARD" && value !== 0 ? -value : value);
}

type AccountFormProps = { account?: AccountSummary; onDone: () => void };

/** Hesap ekleme ve düzenleme formu */
export function AccountForm({ account, onDone }: AccountFormProps) {
  const [state, formAction, pending] = useActionState<AccountFormState, FormData>(
    async (prev, formData) => {
      const next = await saveAccount(prev, formData);
      if (next.ok) onDone();
      return next;
    },
    {},
  );
  const [type, setType] = useState<AccountTypeValue>(account?.type ?? "BANK");
  const [name, setName] = useState(account?.name ?? accountTypeInfo.BANK.suggestedName);
  const [color, setColor] = useState(account?.color ?? accountTypeInfo[type].color);
  const [amount, setAmount] = useState(() => initialAmount(account));
  // Kullanıcı elle değiştirmediyse ad ve renk türle birlikte değişir
  const [nameTouched, setNameTouched] = useState(Boolean(account));
  const [colorTouched, setColorTouched] = useState(Boolean(account));
  const isCard = type === "CREDIT_CARD";

  function chooseType(value: string) {
    const next = value as AccountTypeValue;
    setType(next);
    if (!nameTouched) setName(accountTypeInfo[next].suggestedName);
    if (!colorTouched) setColor(accountTypeInfo[next].color);
  }

  return (
    <form action={formAction} className="flex flex-col gap-3.5">
      <FormAlert message={state.errors?.form ?? null} />
      {account && <input type="hidden" name="id" value={account.id} />}

      <Select
        id="account-type"
        name="type"
        label="Tür"
        value={type}
        onValueChange={chooseType}
        options={typeOptions}
        error={state.errors?.type}
      />
      <Input
        id="account-name"
        name="name"
        label="Hesap adı"
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          setNameTouched(true);
        }}
        error={state.errors?.name}
        maxLength={40}
        autoComplete="off"
        required
      />
      <Input
        id="account-amount"
        name="amount"
        label={isCard ? "Kartın borcu (₺)" : "Açılış bakiyesi (₺)"}
        hint={
          isCard
            ? "Hesabı eklediğin andaki borç. Borcun yoksa boş bırak."
            : "Hesabı eklediğin andaki bakiye. Sonraki işlemler buna eklenir."
        }
        placeholder="0,00"
        inputMode="decimal"
        autoComplete="off"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        error={state.errors?.amount}
      />
      <ColorPicker
        name="color"
        label="Renk"
        value={color}
        onValueChange={(next) => {
          setColor(next);
          setColorTouched(true);
        }}
        options={colorPalette}
        error={state.errors?.color}
      />

      <div className="mt-1 flex justify-end gap-2">
        <Button variant="ghost" onClick={onDone}>
          Vazgeç
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Kaydediliyor…" : account ? "Kaydet" : "Hesabı ekle"}
        </Button>
      </div>
    </form>
  );
}
