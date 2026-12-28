// The postal code of a shop, from what the reader found on a receipt. A wrong one gives a wrong distance,
// and a missing one only leaves the distance out. So whenever it is not clear, there is none.

/** What stands right before a postal code: "S570101", "S(570 101)", "Singapore 570101". One with a space and more digits after it is a phone number. */
const MARKED = /(?:(?<![a-z'’])(?:S|SG|S['’]?pore)|Singapore|postal\s?code|postcode)[\s(),.:-]{0,3}(\d{6}(?!-?\d)|\d{3} \d{3}(?![\s.-]{0,2}\d))/gi;
/** Then the address is not only that of the shop. */
const HEAD_OFFICE = /\bH\.?Q\b|\bhead\s?(?:office|quarters?)\b|\b(?:registered|regd?\.?)\s(?:office|address)\b/i;

const marked = (words: string) => [...new Set([...words.matchAll(MARKED)].map(found => found[1]!.replace(' ', '')))];
/** Also with signs between the digits, as a unit has them. */
const standsIn = (digits: string, words: string) => new RegExp(`(?<!\\d)${[...digits].join('[^a-z\\d]*')}(?!\\d)`, 'i').test(words);

/**
 * `code` is what the reader took for the postal code, and `address` is all of the address. In the address only
 * a marked number counts. The code of the reader counts unless the address has another one, or has the same
 * digits without a mark: then they can be the number of an outlet or a unit.
 */
export function postalOf(code: string, address: string): string | null {
  const inAddress = marked(address);
  if (HEAD_OFFICE.test(address) || inAddress.length > 1) return null;
  const inCode = /^\d{3} ?\d{3}$/.test(code) ? [code.replace(' ', '')] : marked(code);
  const given = inCode.length === 1 ? inCode[0]! : null;
  const [printed] = inAddress;
  if (printed) return given && given !== printed ? null : printed;
  return given && !standsIn(given, address) ? given : null;
}
