import { statSync, readFileSync } from 'node:fs';
import { PICTURES, type PictureId } from '../../src/data';
import { isDay } from './days';

// Names from earlier price files and picture sheets.
const FILE_PICTURES = {
  ...PICTURES, Kopi: PICTURES.Coffee, Paper: PICTURES['Kitchen towel'], 'Cooking oil': PICTURES.Oil,
  Chicken: PICTURES.Meat, Apples: PICTURES.Fruit, Carrots: PICTURES.Vegetables, 'Soy sauce': PICTURES.Sauce,
  Detergent: PICTURES.Cleaning, 'Green tea': PICTURES.Tea, Mochi: PICTURES.Desserts, Sweets: PICTURES.Desserts, Greens: PICTURES.Broccoli,
};

export interface Product {
  /** With its size, such as "SongHe Thai Rice 5kg". */
  name: string;
  picture?: PictureId;
  /** How receipts may print it. */
  others: string;
  /** The day its prices were checked. */
  checked: string;
  /** In cents, by shop. */
  prices: Record<string, number>;
}

export interface PriceList {
  shops: string[];
  products: Product[];
  /** What is wrong, each with its line, for the owner. */
  problems: string[];
}

/** In place of a day, it marks an invented price. Whatever else changes in its line or its shop, it never reaches a shopper as a real one. */
const INVENTED = 'example';

const FIXED = ['product', 'size', 'picture', 'other names', 'checked'];

/** The rows of a CSV file, each with the line it starts on. Cells can be in quotes, also with commas and new lines inside. */
export function rowsOf(text: string): { line: number; cells: string[] }[] {
  const rows: { line: number; cells: string[] }[] = [];
  let line = 1;
  let row = { line, cells: [] as string[] };
  let cell = '';
  let quoted = false;
  const endCell = () => {
    row.cells.push(cell.trim());
    cell = '';
  };
  const endRow = () => {
    endCell();
    if (row.cells.some(Boolean)) rows.push(row);
    row = { line, cells: [] };
  };
  const all = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  for (let i = 0; i < all.length; i++) {
    const c = all[i]!;
    if (c === '\n') line++;
    if (quoted) {
      if (c !== '"') cell += c;
      else if (all[i + 1] === '"') cell += all[++i];
      else quoted = false;
    } else if (c === '"' && !cell.trim()) {
      cell = '';
      quoted = true;
    } else if (c === ',') endCell();
    else if (c === '\n') endRow();
    else cell += c;
  }
  endRow();
  return rows;
}

/** "14.90" and "$14.9" are 1490 cents. */
function cents(text: string): number | null {
  const match = /^\$?\s*(\d{1,5})(?:\.(\d{1,2}))?$/.exec(text);
  const value = match ? Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0')) : 0;
  return value > 0 ? value : null;
}

/** 2026-12-28, or 28/12/2026 as a spreadsheet in Singapore likes to save it. */
function day(text: string): string | null {
  const local = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
  const iso = local ? `${local[3]}-${local[2]!.padStart(2, '0')}-${local[1]!.padStart(2, '0')}` : text;
  return isDay(iso) ? iso : null;
}

/** Reads the whole file. A line with something wrong is named and left out, and the others still work. */
export function readPrices(text: string, today: string): PriceList {
  const [head, ...rows] = rowsOf(text);
  const names = head?.cells.map(cell => cell.toLowerCase()) ?? [];
  if (FIXED.some((name, i) => names[i] !== name)) {
    return { shops: [], products: [], problems: [`line 1: the first columns must be ${FIXED.join(', ')}`] };
  }
  const shops = head!.cells.slice(FIXED.length);
  const problems: string[] = [];
  const used = new Set<string>();
  shops.forEach((name, i) => {
    if (name && shops.findIndex(other => other.toLowerCase() === name.toLowerCase()) !== i) problems.push(`line 1: ${name} is there twice, and only the first one counts`);
  });
  const products: Product[] = [];
  let invented = 0;
  for (const { line, cells } of rows) {
    const [product = '', size = '', picture = '', others = '', checked = ''] = cells;
    const wrong = (what: string) => void problems.push(`line ${line}: ${what}`);
    const name = `${product} ${size}`.trim();
    if (!product) {
      wrong('there is no product');
      continue;
    }
    if (used.has(name.toLowerCase())) {
      wrong(`${name} is there twice`);
      continue;
    }
    const prices: Record<string, number> = {};
    let bad = '';
    cells.slice(FIXED.length).forEach((text, i) => {
      if (!text) return;
      const shop = shops[i];
      const price = cents(text);
      if (!shop) bad ||= `"${text}" is not under a shop`;
      else if (price === null) bad ||= `"${text}" at ${shop} is not a price`;
      else prices[shop] ??= price;
    });
    const drawing = Object.entries(FILE_PICTURES).find(([name]) => name.toLowerCase() === picture.toLowerCase())?.[1];
    const known = { name, others, ...(drawing && { picture: drawing }) };
    if (checked.toLowerCase() === INVENTED) {
      invented++;
      used.add(name.toLowerCase());
      products.push({ ...known, checked: '', prices: {} });
      continue;
    }
    const seen = checked ? day(checked) : null;
    if (!bad && checked && !seen) bad = `"${checked}" is not a day such as 2026-12-28`;
    if (!bad && seen && seen > today) bad = `${checked} has not come yet`;
    if (!bad && !seen && Object.keys(prices).length) bad = 'it has prices, but not the day they were checked';
    if (bad) {
      wrong(bad);
      continue;
    }
    if (picture && !drawing) wrong(`there is no picture "${picture}", so the reader can pick one`);
    used.add(name.toLowerCase());
    products.push({ ...known, checked: seen ?? '', prices });
  }
  if (invented) problems.push(`${invented} products say "${INVENTED}" in place of a day, so their invented prices are not used`);
  return { shops: [...new Set(shops.filter(Boolean))], products, problems };
}

/** The file of the owner, read again whenever it has changed. */
export class PriceFile {
  private stamp = '';
  private list: PriceList = { shops: [], products: [], problems: [] };

  constructor(
    private path: string,
    private read: (text: string) => PriceList,
    private say: (text: string) => void,
  ) {}

  now(): PriceList {
    let stamp: string;
    let text = '';
    try {
      const { mtimeMs, size } = statSync(this.path);
      stamp = `${mtimeMs} ${size}`;
      if (stamp !== this.stamp) text = readFileSync(this.path, 'utf8');
    } catch {
      stamp = 'missing';
    }
    if (stamp === this.stamp) return this.list;
    this.stamp = stamp;
    if (stamp === 'missing') {
      this.say(`${this.path} is missing${this.list.products.length ? ', so the prices from before still count' : ''}`);
      return this.list;
    }
    this.list = this.read(text);
    this.say(`Prices: ${this.list.products.length} products at ${this.list.shops.length} shops`);
    this.list.problems.forEach(problem => this.say(`Prices, ${problem}`));
    return this.list;
  }
}
