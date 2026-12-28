import { nameFor, RECEIPTS, shop, type ReceiptId } from '../../src/data';
import { isFake, type Fake } from '../../src/fakes';
import { paidTotal } from '../../src/savings';
import type { Book } from './book';
import { addDays, dayOf } from './days';
import type { PriceList } from './priceFile';
import { PROBLEMS, type Reader } from './receipt';

/** Products that no shop has a price for yet. Only the fake reader knows them. */
const NO_PRICES = ['Ayam Brand Sardines,230g', 'Prima Taste Laksa,225g', 'Khong Guan Biscuits,300g', 'F&N Orange,1.5L', 'Yeos Chrysanthemum Tea,6s', 'Darlie Toothpaste,225g'];

/** The sample prices for the fake reader, always checked today, so that they never grow old. */
export const fakePrices = (example: string, today: string) =>
  `${example.trimEnd().replace(/,example,/g, `,${today},`)}\n${NO_PRICES.map(product => `${product},,,`).join('\n')}\n`;

/** The one old price of the samples, see docs/when-unsure.md. On 27 December 2026 it was seen on 3 November. */
export const addOldPrice = (book: Book, today: string) => book.put('Lipton Green Tea 20s', 'Giant', 560, addDays(today, -54));

type Row = [line: string, product: string, quantity: number, cents: number, byWeight?: boolean];
const MIXED: Row[] = [
  ['SONGHE RICE 5KG', 'SongHe Thai Rice 5kg', 1, 1490],
  ['KOKA NDL 5S 2 FOR 6.20', 'Koka Chicken Noodles 5s', 2, 620],
  ['OWL KOPI-O 30S', 'Owl Kopi-O 30s', 1, 780],
  ['HL ROSELLE JAM 340G', '', 1, 480],
  ['BANANAS 0.62KG', '', 1, 215, true],
  ['PLASTIC BAG', '', 1, 10],
];

/** Nothing here is in the price file, and never will be. */
const CLOTHES: Row[] = [
  ['U AIRISM COTTON T-SHIRT', '', 2, 3980],
  ['W LINEN SHIRT L/S', '', 1, 4990],
  ['SOCKS 3 PAIRS', '', 1, 1290],
];

function answerFor(fake: Fake, list: PriceList, today: string) {
  const number = (name: string) => list.products.findIndex(p => p.name === name) + 1;
  const receipt = (shop: string, rows: { line: string; product: number; sure?: boolean; quantity?: number; cents: number; by_weight?: boolean }[]) => ({
    kind: 'receipt', shop, day: today, total: rows.reduce((sum, row) => sum + row.cents, 0) / 100,
    items: rows.map(({ line, product, cents, sure = true, quantity = 1, by_weight = false }) => ({ line, product, sure, quantity, amount: cents / 100, by_weight })),
  });
  const fromRows = (rows: Row[]) => rows.map(([line, name, quantity, cents, by_weight]) => ({ line, product: number(name), quantity, cents, by_weight }));
  if (fake === 'mixed') return receipt('Corner Minimart', fromRows(MIXED));
  if (fake === 'clothes') return receipt('Uniqlo', fromRows(CLOTHES));
  if (fake === 'no-prices') {
    return receipt('Corner Minimart', NO_PRICES.map((product, i) => ({ line: product.replace(',', ' ').toUpperCase(), product: number(product.replace(',', ' ')), cents: 245 + i * 130 })));
  }
  const sample = RECEIPTS[(Object.hasOwn(RECEIPTS, fake) ? fake : 'fairprice') as ReceiptId];
  const answer = receipt(shop(sample.shop).name, sample.items.map(item => ({ line: item.printed, product: number(nameFor(item)), sure: item.id !== sample.unclear?.id, cents: item.paid })));
  return { ...answer, total: paidTotal(sample) / 100 };
}

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });

/** Answers with sample receipts, so that everything can be built and tried without a key. */
export const fakeReader = (now: () => Date): Reader => async ({ list, signal, fake }) => {
  const wanted: Fake = isFake(fake) ? fake : 'fairprice';
  if (wanted === 'broken') throw new Error('The fake reader is asked to fail');
  if (wanted === 'slow') await wait(8_000, signal);
  if (wanted === 'stuck') await wait(120_000, signal);
  const problem = PROBLEMS.find(p => p === wanted);
  if (wanted === 'cut-items' || wanted === 'cut-no-prices') {
    // The same receipts as the whole ones, without the last two items and the total
    const whole = answerFor(wanted === 'cut-items' ? 'fairprice' : 'no-prices', list, dayOf(now()));
    return { answer: { ...whole, kind: 'cut-off', total: 0, items: whole.items.slice(0, -2) }, dollars: 0 };
  }
  const answer = problem ? { kind: problem, shop: '', day: '', total: 0, items: [] } : answerFor(wanted, list, dayOf(now()));
  return { answer, dollars: 0 };
};
