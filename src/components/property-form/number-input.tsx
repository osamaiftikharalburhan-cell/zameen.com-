"use client";

import { useState } from "react";

import { Input } from "@/components/ui/input";

type NumberInputProps = Omit<React.ComponentProps<typeof Input>, "value" | "onChange" | "type"> & {
  value: number | null | undefined;
  /** Called with `emptyValue` when the input is cleared. */
  onValueChange: (value: number | null | undefined) => void;
  emptyValue?: null | undefined;
  allowDecimal?: boolean;
};

function parse(text: string): number | undefined {
  const cleaned = text.replace(/,/g, "").trim();
  if (cleaned === "" || cleaned === ".") return undefined;
  const n = Number(cleaned.endsWith(".") ? cleaned.slice(0, -1) : cleaned);
  return Number.isNaN(n) ? undefined : n;
}

function toText(value: number | null | undefined): string {
  return value === null || value === undefined || Number.isNaN(value) ? "" : String(value);
}

/**
 * Text input that hands real numbers to React Hook Form (no string coercion in
 * the schema). Uses inputMode for a numeric keyboard on mobile.
 */
export function NumberInput({
  value,
  onValueChange,
  emptyValue = undefined,
  allowDecimal = false,
  ...props
}: NumberInputProps) {
  // Keep what the user typed (e.g. "2.") while it still matches the stored number;
  // fall back to the stored value when it changes from outside (reset, defaults).
  const [text, setText] = useState(() => toText(value));
  const normalized = value === null || value === undefined ? undefined : value;
  const display = parse(text) === normalized ? text : toText(value);

  return (
    <Input
      {...props}
      type="text"
      inputMode={allowDecimal ? "decimal" : "numeric"}
      value={display}
      onChange={(event) => {
        const raw = event.target.value.replace(/,/g, "").trim();
        const pattern = allowDecimal ? /^\d*\.?\d*$/ : /^\d*$/;
        if (!pattern.test(raw)) return; // ignore letters/symbols
        setText(raw);
        const parsed = parse(raw);
        onValueChange(parsed === undefined ? emptyValue : parsed);
      }}
    />
  );
}
