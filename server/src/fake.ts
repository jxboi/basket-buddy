import { nameFor, PICTURES, RECEIPTS, shop, type ReceiptId } from '../../src/data';
import { isFake, type Fake } from '../../src/fakes';
import { paidTotal } from '../../src/savings';
import type { Book } from './book';
import { addDays, dayOf } from './days';
import type { Locate, Point } from './map';
import type { PriceList } from './priceFile';
import { PROBLEMS, type Reader } from './receipt';
import type { Second } from './second';

// Everything here is invented, so that all of docs/logic.md can be tried without a key, a map service or a real receipt.

/** Products that no shop has a price for yet. Only the fake reader knows them. */
const NO_PRICES: [string, keyof typeof PICTURES][] = [
  ['Ayam Brand Sardines,230g', 'Cans'], ['Prima Taste Laksa,225g', 'Noodles'], ['Khong Guan Biscuits,300g', 'Biscuits'],
  ['F&N Orange,1.5L', 'Drinks'], ['Yeos Chrysanthemum Tea,6s', 'Tea'], ['Darlie Toothpaste,225g', 'Toothpaste'],
];
const nameOf = (product: string) => product.replace(',', ' ');

/** Where the shop on the receipt stands, and three branches of Sheng Siong: 600 m, 1.4 km and 18 km from it. */
const HERE = '570101';
const [NEAR, WALK, FAR] = ['570102', '560103', '640104'];
/** The map service is slow with the first one, and breaks at the second. */
const [SLOW, BROKEN] = ['999998', '999999'];
const POINTS: Record<string, Point> = {
  [HERE]: { lat: 1.35, lon: 103.848 },
  [NEAR]: { lat: 1.355426, lon: 103.848 },
  [WALK]: { lat: 1.35, lon: 103.86058 },
  [FAR]: { lat: 1.35, lon: 103.68626 },
};

/** Stands in for the map service. */
export const fakeMap: Locate = async (postal, signal) => {
  if (postal === SLOW) await wait(5_000, signal);
  if (postal === BROKEN) throw new Error('The stand-in for the map is asked to fail');
  return POINTS[postal] ?? null;
};

/** These prices of Sheng Siong are not in the file. They were seen on receipts, each at its own branch. */
const AT_BRANCHES = [['SongHe Thai Rice 5kg', NEAR, 1410], ['Koka Chicken Noodles 5s', WALK, 285], ['Owl Kopi-O 30s', FAR, 750]] as const;

/** The sample prices for the fake reader, always checked today, so that they never grow old. */
export const fakePrices = (example: string, today: string) => {
  const lines = example.trimEnd().replace(/,example,/g, `,${today},`).split('\n').map(line => {
    const cells = line.split(',');
    if (AT_BRANCHES.some(([name]) => name === `${cells[0]} ${cells[1]}`)) cells[6] = '';
    return cells.join(',');
  });
  return `${[...lines, ...NO_PRICES.map(([product]) => `${product},,${nameOf(product).toUpperCase()},`)].join('\n')}\n`;
};

/** What the samples know from receipts: three branches, and one old price, see docs/when-unsure.md. On 27 December 2026 that one was seen on 3 November. */
export function addSeen(book: Book, today: string) {
  book.put('Lipton Green Tea 20s', { shop: 'Giant', postal: '', price: 560, day: addDays(today, -54) });
  for (const [name, postal, price] of AT_BRANCHES) {
    book.put(name, { shop: 'Sheng Siong', postal, price, day: today });
    book.addBranch('Sheng Siong', postal);
    book.setPoint(postal, POINTS[postal]!);
  }
}

interface Row {
  line: string;
  picture?: keyof typeof PICTURES;
  /** What the reader makes of the line. It is a product of the list, or a guess. */
  name?: string;
  sure?: boolean;
  quantity?: number;
  cents: number;
  deal?: boolean;
  by_weight?: boolean;
}

const MIXED: Row[] = [
  { picture: 'Rice', line: 'SONGHE RICE 5KG', name: 'SongHe Thai Rice 5kg', cents: 1490 },
  { picture: 'Noodles', line: 'KOKA NOODLES 5S', name: 'Koka Chicken Noodles 5s', quantity: 2, cents: 620, deal: true },
  { picture: 'Coffee', line: 'OWL KOPI-O 30S', name: 'Owl Kopi-O 30s', cents: 780 },
  { picture: 'Jam', line: 'HL ROSELLE JAM 340G', name: 'HL Roselle Jam 340g', cents: 480 },
  { picture: 'Bananas', line: 'BANANAS 0.62KG', name: 'Bananas', cents: 215, by_weight: true },
  { line: 'PLASTIC BAG', cents: 10 },
];

/** The names in the mock-up of the owner's page, after one that is known. */
const NEW_NAMES: Row[] = [
  MIXED[0]!,
  { picture: 'Biscuits', line: 'MJ HELLO P/DA.MLK50G', name: 'Meiji Hello Panda Milk 50g', cents: 116 },
  { picture: 'Sugar', line: 'T OKINAWA BRW SGR340', cents: 212 },
  { picture: 'Noodles', line: 'N PC TOM YAM SFD 70G', name: 'Nissin Cup Tom Yam Seafood 70g', cents: 162 },
  { picture: 'Cleaning', line: 'UIC N/P DW S/F+RF&KT', cents: 615 },
  { picture: 'Garlic', line: 'CHN OLD GARLIC200G', name: 'China Old Garlic 200g', cents: 190 },
];

/** Lines that both AIs name. The second one uses other words for some, and one of these is a product that we know already. */
const AGREED: Row[] = [
  MIXED[0]!,
  { picture: 'Biscuits', line: 'MJ HELLO P/DA.MLK50G', name: 'Meiji Hello Panda Milk 50g', cents: 116 },
  { picture: 'Snacks', line: 'L PEPERO-ALMOND 32G', name: 'Lotte Pepero Almond 32g', cents: 135 },
  { picture: 'Bread', line: 'GARDENIA WHT BRD 400G', name: 'Gardenia White Bread 400g', cents: 295 },
  { picture: 'Noodles', line: 'KOKA CHIC NDL 5S', name: 'Koka Noodles Chicken Flavour 5s', cents: 310 },
  { picture: 'Drinks', line: 'POKKA GRN TEA 1000ML', name: 'Pokka Green Tea 1000ml', cents: 220 },
];

/** What the second AI says. Every other line it does not know. */
const SECOND: Record<string, string> = {
  'L PEPERO-ALMOND 32G': 'Lotte Pepero Almond 32g',
  'GARDENIA WHT BRD 400G': 'Gardenia Classic White Bread 400g',
  'KOKA CHIC NDL 5S': 'Koka Noodles Chicken Flavour 5s',
  'POKKA GRN TEA 1000ML': 'Pokka Green Tea 1L',
  'M) MELO P/DA.MLK50G': 'Meiji Hello Panda Milk 50g',
  'T OKINAWA BRW SGR340': 'Taikoo Okinawa Brown Sugar 340g',
  'N PC TOM YAM SFD 70G': 'Nissin Cup Tom Yam Seafood 75g',
};
/** Other words for the same product. */
const ALSO: Record<string, string> = {
  'Gardenia Classic White Bread 400g': 'Gardenia White Bread 400g',
  'Koka Noodles Chicken Flavour 5s': 'Koka Chicken Noodles 5s',
};

/** Stands in for the second AI. */
export const fakeSecond: Second = {
  async names({ lines, signal, fake }) {
    if (fake === 'names-down' || fake === 'shelf-down') throw new Error('The stand-in for the second AI is asked to fail');
    if (fake === 'names-late') await wait(6_000, signal);
    // It says Milk or Choco for the same line, so that both can be tried
    const panda = `Meiji Hello Panda ${fake === 'new-names' || fake === 'names-giant' ? 'Choco' : 'Milk'} 50g`;
    return { names: lines.map(line => (line === 'MJ HELLO P/DA.MLK50G' ? panda : SECOND[line] ?? (fake?.startsWith('shelf') ? line : ''))), sizeless: lines.map(line => /\bpen\b/i.test(line)), dollars: 0 };
  },
  async same({ questions }) {
    const one = (name: string) => ALSO[name] ?? name;
    return { answers: questions.map(({ names: [a, b], known }) => ({ same: one(a) === one(b), known: known.find(name => name === one(a)) ?? null })), dollars: 0 };
  },
};

/** Nothing here is in the price file, and never will be. */
const CLOTHES: Row[] = [
  { picture: 'Shirts', line: 'U AIRISM COTTON T-SHIRT', name: 'Uniqlo U Airism Cotton T-Shirt', quantity: 2, cents: 3980 },
  { picture: 'Shirts', line: 'W LINEN SHIRT L/S', cents: 4990 },
  { picture: 'Socks', line: 'SOCKS 3 PAIRS', cents: 1290 },
];

/** An order confirmation for the home: a free gift without a price, and a total that has the delivery in it. */
const ORDER: Row[] = [
  { picture: 'Washer', line: 'SAMPLE WASHER FRONT LOAD 9KG', cents: 104_700 },
  { line: 'FREE GIFT DETERGENT 3KG', cents: 0 },
  { picture: 'Fridge', line: 'SAMPLE FRIDGE 3 DOOR 365L', cents: 138_000 },
];

function answerFor(fake: Fake, list: PriceList, today: string) {
  const number = (name = '') => list.products.findIndex(p => p.name === name) + 1;
  const receipt = (shop: string, rows: Row[], more: object = {}) => ({
    kind: 'receipt', shop, groceries: true, address: '', postal_code: '', currency: '', abroad: false, day: today,
    total: rows.reduce((sum, row) => sum + row.cents, 0) / 100,
    items: rows.map(({ line, name = '', picture = 'none', cents, sure = true, quantity = 1, deal = false, by_weight = false }) =>
      ({ line, name, picture, product: number(name), sure, quantity, amount: cents / 100, deal, by_weight })),
    ...more,
  });
  const minimart = (more: object = {}, rows = MIXED) => receipt('Corner Minimart', rows, { address: `1 Sample Street, Singapore ${HERE}`, postal_code: HERE, ...more });
  switch (fake) {
    case 'mixed': return minimart();
    case 'all-far': return minimart({}, [MIXED[2]!, MIXED[5]!]);
    case 'no-day': return minimart({ day: '' });
    case 'too-old': return minimart({ day: addDays(today, -29) });
    case 'wrong-total': return minimart({ total: 36.01 });
    // The total is right, and one line is not there
    case 'unread-line': return minimart({ items: minimart().items.map((item, i) => (i === 3 ? { ...item, line: '', name: '', amount: 0 } : item)) });
    case 'odd-price': return minimart({}, [{ ...MIXED[0]!, cents: 500 }, MIXED[2]!]);
    case 'no-shop': return minimart({ shop: '' });
    case 'ringgit': return receipt('Lotus’s', MIXED, { currency: 'RM', abroad: true, address: 'Jalan Sample, 80000 Johor Bahru' });
    case 'map-slow': return minimart({ shop: 'Slow Map Mart', postal_code: SLOW });
    case 'map-broken': return minimart({ shop: 'Broken Map Mart', postal_code: BROKEN });
    // As if a model had passed on what it was told to leave out
    case 'delivery': return minimart({
      address: `1 Sample Street, Singapore ${HERE}. Deliver to: Tan Mei Ling, 12 Bedok North Street 1 #05-123, Singapore 460012, tel 9123 4567`,
      customer: 'Tan Mei Ling', phone: '9123 4567', deliver_to: '12 Bedok North Street 1 #05-123, Singapore 460012',
      items: [...minimart().items, { ...minimart().items[5]!, line: 'DELIVER TO TAN MEI LING 9123 4567', amount: 0 }],
    });
    case 'new-names': return receipt('FairPrice', NEW_NAMES, { postal_code: HERE });
    // The same names at another shop, a little cheaper
    case 'names-giant': return receipt('Giant', NEW_NAMES.map(row => ({ ...row, cents: row.cents - 10 })), { postal_code: WALK });
    case 'names-agree': case 'names-late': case 'names-down': return receipt('FairPrice', AGREED, { postal_code: HERE });
    // The same items at another shop, a little cheaper
    case 'names-agree-giant': return receipt('Giant', AGREED.map(row => ({ ...row, cents: row.cents - 10 })), { postal_code: WALK });
    case 'names-misread': return receipt('FairPrice', AGREED.slice(0, 2).map((row, i) => (i ? { ...row, line: 'M) MELO P/DA.MLK50G' } : row)), { postal_code: HERE });
    case 'clothes': return receipt('Uniqlo', CLOTHES, { groceries: false, postal_code: HERE });
    case 'order': return receipt('Sample Electrical', ORDER, { groceries: false, total: 2460 });
    case 'no-prices': return minimart({}, NO_PRICES.map(([product, picture], i) => ({ picture, line: nameOf(product).toUpperCase(), name: nameOf(product), cents: 245 + i * 130 })));
  }
  const sample = RECEIPTS[(Object.hasOwn(RECEIPTS, fake) ? fake : 'fairprice') as ReceiptId];
  const pictures = Object.keys(PICTURES) as (keyof typeof PICTURES)[];
  const rows = sample.items.map(item => ({
    line: item.printed, name: nameFor(item), sure: item.id !== sample.unclear?.id, cents: item.paid,
    picture: pictures.find(key => PICTURES[key] === item.id),
  }));
  return receipt(shop(sample.shop).name, rows, { total: paidTotal(sample) / 100, ...(sample.shop === 'shengsiong' && { postal_code: FAR }) });
}

interface FakeLabel {
  line: string;
  picture?: keyof typeof PICTURES;
  cents: number;
  offer?: number;
  until?: string;
  barcode?: string;
  clear?: boolean;
  name?: string;
  sizeless?: boolean;
  missing?: 'name' | 'size' | 'price' | 'several';
  /** The name is from the one product beside the one sign. */
  pack?: boolean;
  saving?: number;
}

/** Food at a shop that is a little dearer than others, and things for a desk. Nothing that a sample receipt has no other price for, or it would get one. */
const FOOD: FakeLabel[] = [
  { picture: 'Rice', line: 'SongHe Thai Rice 5kg', cents: 1490 }, { picture: 'Eggs', line: 'Seng Choon Eggs 30s', cents: 890 }, { picture: 'Coffee', line: 'Owl Kopi-O 30s', cents: 790 },
  { picture: 'Milk', line: 'Meiji Fresh Milk 2L', cents: 699 }, { picture: 'Noodles', line: 'Koka Chicken Noodles 5s', cents: 320 }, { picture: 'Oil', line: 'Knife Cooking Oil 2L', cents: 899 },
  { picture: 'Biscuits', line: 'Sample Crackers 300g', cents: 370 }, { picture: 'Cans', line: 'Sample Tuna 185g', cents: 340 }, { picture: 'Toothpaste', line: 'Sample Toothpaste 120g', cents: 420 },
  { picture: 'Honey', line: 'Sample Honey 500g', cents: 950 }, { picture: 'Jam', line: 'HL Roselle Jam 340g', cents: 480 },
  // Not clear, so it does not count
  { picture: 'Snacks', line: 'Sample Crisps 1?0g', cents: 215, clear: false },
];
const DESK: FakeLabel[] = [
  { picture: 'Pens', line: 'Sample Gel Pen 0.5 Blue 3s', cents: 590, barcode: '4006381333931' }, { picture: 'Notebooks', line: 'Sample Notebook 80 sheets', cents: 450 },
  { picture: 'Batteries', line: 'Sample AA Batteries 4s', cents: 795 },
  // Such a pen has no pack size, so it counts. Crackers have one, and nobody can tell which
  { picture: 'Pens', line: 'Sample Roller Pen 0.7 Red', cents: 290, sizeless: true },
  { picture: 'Biscuits', line: 'Sample Fish Crackers', cents: 320 },
];

/** One big sign, and a bottle held up in front of it. */
const SIGN: FakeLabel = { picture: 'Oil', line: 'Samplebrand Canola Oil 3L', cents: 1450, saving: 600, pack: true };

function shelfFor(fake: string | undefined, list: PriceList, today: string) {
  const labels: FakeLabel[] = ({
    'shelf-none': FOOD.slice(6, 11),
    'shelf-pens': DESK, 'shelf-down': DESK,
    'shelf-offers': [
      { ...FOOD[0]!, offer: 1300, until: today }, { ...FOOD[1]!, offer: 790 }, { ...FOOD[2]!, offer: 700, until: addDays(today, -1) },
      // Only a price for members or for several, so nothing for one
      { ...FOOD[3]!, cents: 0 },
    ],
    'shelf-sign': [SIGN],
    unread: [FOOD.at(-1)!],
    'shelf-crowd': [], 'shelf-no-price': [],
    'shelf-no-size': [{ ...SIGN, line: 'Samplebrand Canola Oil', pack: false, clear: false, missing: 'size' }],
    'shelf-no-name': [{ ...SIGN, line: '', pack: false, clear: false, missing: 'name' }],
    'shelf-twice': [FOOD[0]!, FOOD[0]!, FOOD[1]!, { ...FOOD[1]!, cents: 690 }, FOOD[3]!],
    'shelf-long': [...FOOD.slice(0, 2), { picture: 'Electronics', line: 'Samplebrand Extra Long Lasting Rechargeable Batteries 12s', cents: 2490 }],
  } as Record<string, FakeLabel[]>)[fake ?? ''] ?? FOOD;
  return {
    kind: fake === 'shelf-no-price' ? 'none' : 'labels',
    seen: fake === 'shelf-crowd' ? 190 : labels.length,
    one_product: labels.length === 1,
    labels: labels.map(({ line, picture = 'none', cents, offer = 0, until = '', barcode = '', clear = true, name = line, sizeless = false, pack = false, saving = 0, missing = clear ? 'nothing' : 'several' }) => ({
      name_from: pack ? 'pack' : 'label', pack_fits: true, saving, missing, line, size: '', size_from: 'nowhere', article: '', clear, name, no_pack_size: sizeless, product: list.products.findIndex(p => p.name === name) + 1, sure: true, picture, barcode, price: cents / 100, offer: offer / 100, offer_until: until, by_weight: false,
    })),
  };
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
export const fakeReader = (now: () => Date): Reader => async ({ list, signal, fake, shelf }) => {
  if (shelf && fake !== 'broken' && fake !== 'stuck') return { answer: shelfFor(fake, list, shelf), dollars: 0 };
  const wanted: Fake = isFake(fake) ? fake : 'fairprice';
  if (wanted === 'broken') throw new Error('The fake reader is asked to fail');
  if (wanted === 'slow') await wait(8_000, signal);
  if (wanted === 'stuck') await wait(120_000, signal);
  const today = dayOf(now());
  const problem = PROBLEMS.find(p => p === wanted);
  if (problem) return { answer: { ...answerFor('no-shop', list, today), kind: problem, day: '', total: 0, items: [] }, dollars: 0 };
  if (wanted === 'cut-items' || wanted === 'cut-no-shop' || wanted === 'cut-no-prices') {
    // The same receipts as the whole ones, without the last two items and the total
    const whole = answerFor(wanted === 'cut-items' ? 'fairprice' : wanted === 'cut-no-shop' ? 'no-shop' : 'no-prices', list, today);
    return { answer: { ...whole, kind: 'cut-off', total: 0, items: whole.items.slice(0, -2) }, dollars: 0 };
  }
  return { answer: answerFor(wanted, list, today), dollars: 0 };
};
