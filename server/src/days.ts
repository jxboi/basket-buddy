/** Days are text, YYYY-MM-DD, and always days in Singapore. */
const singapore = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Singapore', year: 'numeric', month: '2-digit', day: '2-digit' });
export const dayOf = (time: Date): string => singapore.format(time);

/** Is it a day that exists? 31 February is not. */
export const isDay = (text: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const time = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(time.getTime()) && time.toISOString().startsWith(text);
};

export const addDays = (day: string, days: number): string =>
  new Date(Date.parse(`${day}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

/** A price older than this no longer counts, see docs/when-unsure.md. */
export const FRESH = 28;
export const isOld = (day: string, today: string): boolean => day < addDays(today, -FRESH);
