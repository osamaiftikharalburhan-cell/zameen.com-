import { z } from "zod";

/**
 * Input sanitization for user-written text, shared by the browser forms and the
 * server (it runs inside the Zod schemas, so every API route / server action
 * that validates with them stores clean text).
 *
 * React escapes everything it renders, so this isn't about HTML injection on our
 * own pages. It removes characters that have no business in a listing or a
 * message and that can be abused elsewhere (notifications, WhatsApp text,
 * e-mails, CSV exports, admin views):
 *   - ASCII control characters (NUL, backspace, escape, …)
 *   - Unicode bidi overrides (used to visually reverse text, e.g. "fake.exe" tricks)
 *   - zero-width characters (used to dodge duplicate / keyword checks)
 * and normalises to Unicode NFC so look-alike sequences compare equal.
 */

/** Builds a global character-class regex from code point ranges (keeps this file plain ASCII). */
function charClass(ranges: [number, number][]): RegExp {
  const hex = (n: number) => `\\u${n.toString(16).padStart(4, "0")}`;
  const body = ranges.map(([from, to]) => (from === to ? hex(from) : `${hex(from)}-${hex(to)}`)).join("");
  return new RegExp(`[${body}]`, "g");
}

// C0 controls except \t \n \r, DEL, and C1 controls.
const CONTROL_CHARS = charClass([
  [0x00, 0x08],
  [0x0b, 0x0c],
  [0x0e, 0x1f],
  [0x7f, 0x9f],
]);
// Bidi embedding/override (U+202A–U+202E) and isolate (U+2066–U+2069) controls.
const BIDI_CONTROLS = charClass([
  [0x202a, 0x202e],
  [0x2066, 0x2069],
]);
// Zero-width space, zero-width joiner, word joiner, BOM. (The zero-width non-joiner,
// U+200C, is used in Urdu/Persian typography, so it is kept.)
const ZERO_WIDTH = charClass([
  [0x200b, 0x200b],
  [0x200d, 0x200d],
  [0x2060, 0x2060],
  [0xfeff, 0xfeff],
]);

/** Multi-line text (descriptions, messages): keeps line breaks, collapses 3+ blank lines. */
export function cleanText(value: string): string {
  return value
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(CONTROL_CHARS, "")
    .replace(BIDI_CONTROLS, "")
    .replace(ZERO_WIDTH, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Single-line text (names, titles): also turns tabs/newlines into one space. */
export function cleanLine(value: string): string {
  return cleanText(value).replace(/\s+/g, " ");
}

/** z.string() that is sanitized as multi-line text before the other checks run. */
export function textField() {
  return z.string().overwrite(cleanText);
}

/** z.string() that is sanitized as a single line before the other checks run. */
export function lineField() {
  return z.string().overwrite(cleanLine);
}
