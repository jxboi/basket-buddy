// The postal code of a shop, from what the reader found on a receipt. A wrong one gives a wrong distance,
// and a missing one only leaves the distance out. So a number counts only when it is clear.

/** What stands right before a postal code: "S570101", "S(570 101)", "Singapore 570101". */
const MARKED = /(?:\b(?:S|SG|S['’]?pore)|Singapore|postal\s?code|postcode)[\s(),.:-]{0,3}(\d{3} ?\d{3})(?!-?\d)/gi;
/** Six digits by themselves, but not in a unit such as "#01-123456". */
const BARE = /(?<![\d#/-]|# )\d{6}(?!-?\d)/g;
/** After one of these it is the number of something else. */
const OTHER = /\b(?:outlet|store|shop|branch|unit|blk|block|tel|telephone|phone|mobile|hp|fax|hotline|no|nos|number|reg|regn|gst|uen|roc|rcb|id|pos|till|terminal|counter|cashier|receipt|invoice|order|ref|member|licen[cs]e)\W*$/i;

const marked = (words: string) => [...new Set([...words.matchAll(MARKED)].map(found => found[1]!.replace(' ', '')))];
const bare = (words: string) => [...new Set([...words.matchAll(BARE)].filter(found => !OTHER.test(words.slice(0, found.index))).map(found => found[0]))];
/** The only one, or nothing when there are several. */
const only = (codes: string[]) => (codes.length === 1 ? codes[0]! : null);

/** `code` is what the reader took for the postal code, and `address` is all of the address. */
export function postalOf(code: string, address: string): string | null {
  const inAddress = marked(address);
  const whole = /^\d{3} ?\d{3}$/.exec(code)?.[0].replace(' ', '');
  const given = whole ?? only(marked(code)) ?? only(bare(code));
  if (given) return !inAddress.length || inAddress.includes(given) ? given : null;
  return inAddress.length ? only(inAddress) : only(bare(address));
}
