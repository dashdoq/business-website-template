"use client";

import { useTransition } from "react";
import { idle } from "@/lib/form-state";
import { updateCartLine } from "../actions";

export function QuantitySelect({ itemId, quantity, max, label }: { itemId: string; quantity: number; max: number; label: string }) {
  const [pending, start] = useTransition();
  return (
    <select
      key={quantity}
      aria-label={label}
      defaultValue={quantity}
      disabled={pending}
      onChange={(e) => {
        const form = new FormData();
        form.set("itemId", itemId);
        form.set("quantity", e.target.value);
        start(async () => void (await updateCartLine(idle, form)));
      }}
      className="field w-auto py-1.5"
    >
      {Array.from({ length: Math.max(max, quantity) }, (_, i) => <option key={i + 1}>{i + 1}</option>)}
    </select>
  );
}
