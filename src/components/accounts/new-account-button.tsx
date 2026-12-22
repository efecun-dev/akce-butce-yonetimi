"use client";

import { useState } from "react";
import { PlusIcon } from "@/components/icons";
import { Button, Dialog } from "@/components/ui";
import { AccountForm } from "./account-form";

/** "Hesap ekle" düğmesi ve açtığı pencere */
export function NewAccountButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <PlusIcon width={16} height={16} />
        Hesap ekle
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Hesap ekle">
        <AccountForm onDone={() => setOpen(false)} />
      </Dialog>
    </>
  );
}
