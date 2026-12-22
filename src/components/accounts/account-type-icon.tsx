import { BankIcon, BoxIcon, CardIcon, CoinsIcon, WalletIcon } from "@/components/icons";
import type { AccountTypeValue } from "@/lib/account-schema";

export const accountTypeIcon = {
  BANK: BankIcon,
  CASH: WalletIcon,
  CREDIT_CARD: CardIcon,
  SAVINGS: CoinsIcon,
  OTHER: BoxIcon,
} as const satisfies Record<AccountTypeValue, unknown>;

/** Hesabın rengiyle boyanmış tür ikonu */
export function AccountBadge({ type, color }: { type: AccountTypeValue; color: string | null }) {
  const Icon = accountTypeIcon[type];
  const tint = color ?? "var(--akce-muted)";
  return (
    <span
      aria-hidden="true"
      className="flex size-8 shrink-0 items-center justify-center rounded-md"
      style={{ color: tint, backgroundColor: `color-mix(in srgb, ${tint} 14%, transparent)` }}
    >
      <Icon width={17} height={17} />
    </span>
  );
}
