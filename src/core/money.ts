const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

/** The most one expense can be: $99,999,999.99. */
export const MOST = 9_999_999_999;

export const money = (cents: number): string => dollars.format(cents / 100);

/** The amount as someone would type it: 12.5 becomes "12.50", 12 stays "12". */
export const typed = (cents: number): string => (cents % 100 ? (cents / 100).toFixed(2) : String(cents / 100));

/**
 * Reads an amount the way people write one: "12", "12.5", ".99", "$1,234.50",
 * and "12,50" from a keyboard whose decimal key is a comma. Gives null for
 * anything else, and for an amount of nothing.
 */
export function readMoney(text: string): number | null {
  let s = text.trim().replace(/^\$\s*/, '').replace(/\s/g, '');
  if (/^\d*,\d{1,2}$/.test(s)) s = s.replace(',', '.');
  else if (/^\d{1,3}(?:,\d{3})+(?:\.\d{0,2})?$/.test(s)) s = s.replace(/,/g, '');
  const m = /^(\d*)(?:\.(\d{0,2}))?$/.exec(s);
  if (!m || (!m[1] && !m[2])) return null;
  const cents = Number(m[1] || 0) * 100 + Number((m[2] ?? '').padEnd(2, '0'));
  return cents > 0 && cents <= MOST ? cents : null;
}
