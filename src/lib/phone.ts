/** "+923211234567" → "0321-1234567" (how mobile numbers are written locally). */
export function formatLocalPhone(phone: string): string {
  const match = /^\+92(3\d{2})(\d{7})$/.exec(phone);
  if (match) return `0${match[1]}-${match[2]}`;
  return phone.startsWith("+92") ? `0${phone.slice(3)}` : phone;
}

/** `tel:` link for a stored number. */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

/** wa.me link (international digits only), with an optional pre-filled message. */
export function whatsappHref(phone: string, text?: string): string {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = `92${digits.slice(1)}`;
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
