export function normalizePhoneForWhatsApp(phone?: string | null): string {
  if (!phone) return '';
  // Strip spaces, dashes, brackets, plus
  let digits = String(phone).replace(/[^\d]/g, '');
  // Convert local Nigerian format 080... -> 23480...
  if (digits.startsWith('0') && digits.length === 11) {
    digits = `234${digits.slice(1)}`;
  }
  // If already starts with 234, keep it
  return digits;
}

export function openWhatsApp(phone: string | undefined | null, message: string) {
  const clean = normalizePhoneForWhatsApp(phone);
  if (!clean) return false;
  const url = `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
  return true;
}