/** Formun üstünde gösterilen hata kutusu. Ekran okuyucular hemen duyurur. */
export function FormAlert({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="border-error/40 bg-error/10 text-error rounded-md border px-2.5 py-2 text-sm"
    >
      {message}
    </div>
  );
}

/** "ya da" ayracı */
export function OrDivider() {
  return (
    <div className="text-muted flex items-center gap-3 text-xs" aria-hidden="true">
      <span className="bg-line h-px flex-1" />
      ya da
      <span className="bg-line h-px flex-1" />
    </div>
  );
}
