import { SwapIcon } from "@/components/icons";
import { Select, type SelectOption } from "@/components/ui";

type TransferAccountsProps = {
  options: SelectOption[];
  fromId: string;
  /** Seçilmediyse boş */
  toId: string;
  onChange: (fromId: string, toId: string) => void;
  /** Hedef kredi kartıysa bunun neden gider olmadığı açıklanır */
  isCardPayment: boolean;
  errors: { from?: string; to?: string };
};

/** Transferin iki hesabı. Karşı tarafta duran hesap seçilirse iki hesap yer değiştirir. */
export function TransferAccounts({
  options,
  fromId,
  toId,
  onChange,
  isCardPayment,
  errors,
}: TransferAccountsProps) {
  return (
    <>
      <Select
        id="entry-account"
        name="accountId"
        label="Nereden"
        placeholder="Hesap seç"
        value={fromId}
        onValueChange={(id) => onChange(id, id === toId ? fromId : toId)}
        options={options}
        error={errors.from}
      />
      <div className="relative">
        <Select
          id="entry-to-account"
          name="toAccountId"
          label="Nereye"
          placeholder="Hesap seç"
          value={toId}
          onValueChange={(id) => onChange(id === fromId ? toId : fromId, id)}
          options={options}
          hint={
            isCardPayment
              ? "Kart borcu ödemek gider sayılmaz; giderler kartla harcarken yazılır."
              : undefined
          }
          error={errors.to}
        />
        <button
          type="button"
          disabled={!toId}
          onClick={() => onChange(toId, fromId)}
          // after: dokunma alanı yazıdan geniş olsun
          className="text-muted hover:text-text focus-visible:outline-primary absolute top-0 right-0 flex h-5 items-center gap-1 rounded-sm text-xs font-medium transition after:absolute after:-inset-x-2 after:-inset-y-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <SwapIcon width={14} height={14} />
          Yer değiştir
        </button>
      </div>
    </>
  );
}
