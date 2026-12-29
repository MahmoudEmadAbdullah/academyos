export function whatsappHref(phone: string | null | undefined, text: string): string | null {
  let digits = (phone ?? "").replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (/^01\d{9}$/.test(digits)) digits = `2${digits}`;
  if (digits.length < 8) return null;

  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
