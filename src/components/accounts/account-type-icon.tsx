import { BankIcon, BoxIcon, CardIcon, CoinsIcon, WalletIcon } from "@/components/icons";
import { IconBadge } from "@/components/ui";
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
  return <IconBadge icon={accountTypeIcon[type]} color={color} />;
}
