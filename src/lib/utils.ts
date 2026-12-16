import type { AreaUnit } from "@prisma/client";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

const CRORE = 10_000_000;
const LAKH = 100_000;
const THOUSAND = 1_000;

/** Up to 2 decimals, trailing zeros removed: 1.50 → "1.5", 2.00 → "2". */
function trimDecimals(value: number): string {
  return Number(value.toFixed(2)).toString();
}

/**
 * Formats a PKR amount the way Pakistanis read prices.
 *   15_000_000  → "1.5 Crore"
 *   8_500_000   → "85 Lakh"
 *   45_000      → "45 Thousand"
 *   900         → "900"
 *
 * Prices are BigInt in the database — convert with `Number(price)` on the server
 * before passing them to client components (BigInt isn't serializable).
 */
export function formatPrice(amount: number): string {
  if (!Number.isFinite(amount) || amount < 0) return "—";
  if (amount >= CRORE) return `${trimDecimals(amount / CRORE)} Crore`;
  if (amount >= LAKH) return `${trimDecimals(amount / LAKH)} Lakh`;
  if (amount >= THOUSAND) return `${trimDecimals(amount / THOUSAND)} Thousand`;
  return amount.toLocaleString("en-PK");
}

/**
 * Compact price for map markers.
 *   15_000_000 → "1.5 Cr"   8_500_000 → "85 Lac"   45_000 → "45K"
 */
export function formatPriceShort(amount: number): string {
  if (!Number.isFinite(amount) || amount < 0) return "—";
  if (amount >= CRORE) return `${trimDecimals(amount / CRORE)} Cr`;
  if (amount >= LAKH) return `${trimDecimals(amount / LAKH)} Lac`;
  if (amount >= THOUSAND) return `${trimDecimals(amount / THOUSAND)}K`;
  return amount.toLocaleString("en-PK");
}

/** Same as `formatPrice`, with the currency: "PKR 1.5 Crore". */
export function formatPKR(amount: number): string {
  return `PKR ${formatPrice(amount)}`;
}

/** Full number with Pakistani digit grouping: 15000000 → "1,50,00,000". */
export function formatPKRFull(amount: number): string {
  return `PKR ${amount.toLocaleString("en-IN")}`;
}

const AREA_UNIT_LABELS: Record<AreaUnit, { singular: string; plural: string }> = {
  MARLA: { singular: "Marla", plural: "Marla" },
  KANAL: { singular: "Kanal", plural: "Kanal" },
  SQFT: { singular: "Sq. Ft.", plural: "Sq. Ft." },
  SQYD: { singular: "Sq. Yd.", plural: "Sq. Yd." },
};

/** 10, MARLA → "10 Marla"; 1200, SQFT → "1,200 Sq. Ft." */
export function formatArea(area: number, unit: AreaUnit): string {
  const label = AREA_UNIT_LABELS[unit];
  const value = Number.isInteger(area) ? area.toLocaleString("en-PK") : trimDecimals(area);
  return `${value} ${area === 1 ? label.singular : label.plural}`;
}
