"use client";

import { useState, type DragEvent } from "react";
import { ImportIcon } from "@/components/icons";
import { cn } from "@/lib/cn";

/** Dosya seçme ve sürükleyip bırakma alanı */
export function FileDrop({ onFile }: { onFile: (file: File) => void }) {
  const [isOver, setIsOver] = useState(false);

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    setIsOver(false);
    const file = event.dataTransfer.files[0];
    if (file) onFile(file);
  }

  return (
    <label
      onDragOver={(event) => {
        event.preventDefault();
        setIsOver(true);
      }}
      onDragLeave={() => setIsOver(false)}
      onDrop={handleDrop}
      className={cn(
        "flex cursor-pointer flex-col items-center gap-1 rounded-md border border-dashed px-4 py-8 text-center transition-colors",
        "has-[:focus-visible]:outline-primary has-[:focus-visible]:outline-2",
        isOver ? "border-primary bg-surface-2" : "border-line hover:bg-surface-2",
      )}
    >
      <input
        id="import-file"
        type="file"
        accept=".csv,.txt,.tsv,text/csv,text/plain"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          // Aynı dosya düzeltilip yeniden seçilebilsin
          event.target.value = "";
          if (file) onFile(file);
        }}
      />
      <ImportIcon width={22} height={22} className="text-muted mb-1" />
      <span className="text-sm font-medium">CSV dosyasını seç ya da buraya bırak</span>
      <span className="text-muted max-w-md text-xs">
        Ekstreyi bankanın internet şubesinden CSV olarak indir. Excel indirdiysen Excel’de “Farklı
        kaydet” ile CSV’ye çevir. Dosyan saklanmaz.
      </span>
    </label>
  );
}
