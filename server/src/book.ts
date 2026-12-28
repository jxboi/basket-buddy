import { Database } from 'bun:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type { Known } from '../../src/answer';
import { isOld } from './days';
import type { PriceList } from './priceFile';
import type { Read, ReadItem } from './receipt';

/** The items may miss the total by this much, in cents. Shops round to 5 cents. */
const CLOSE = 5;

/** What receipts taught, and how many photos came today. Nothing in it says who paid a price. */
export class Book {
  private db: Database;

  constructor(path: string) {
    if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
    this.db = new Database(path, { create: true, strict: true });
    // A price that is replaced leaves no trace in the file. Without a row number, not even the order they came in is kept.
    this.db.run('PRAGMA secure_delete = ON');
    this.db.run('CREATE TABLE IF NOT EXISTS prices (product TEXT, shop TEXT, price INTEGER, day TEXT, PRIMARY KEY (product, shop, day)) WITHOUT ROWID');
    this.db.run('CREATE TABLE IF NOT EXISTS photos (code TEXT, day TEXT, sent INTEGER, PRIMARY KEY (code, day)) WITHOUT ROWID');
  }

  /** The newest price of a product at every shop, from the file or from a receipt. */
  known(product: string, list: PriceList, today: string): Record<string, Known> {
    const found: Record<string, Known> = {};
    const add = (shop: string, price: number, day: string) => {
      if (!found[shop] || day >= found[shop].day) found[shop] = { price, day, ...(isOld(day, today) && { old: true as const }) };
    };
    const inFile = list.products.find(p => p.name === product);
    if (inFile) for (const [shop, price] of Object.entries(inFile.prices)) add(shop, price, inFile.checked);
    const rows = this.db.query('SELECT shop, price, day FROM prices WHERE product = $product ORDER BY day').all({ product }) as { shop: string; price: number; day: string }[];
    for (const { shop, price, day } of rows) add(shop, price, day);
    return found;
  }

  put(product: string, shop: string, price: number, day: string) {
    this.db.query('INSERT OR REPLACE INTO prices VALUES ($product, $shop, $price, $day)').run({ product, shop, price, day });
  }

  /** Keeps the prices of a receipt that can be trusted, and says how many of them are new. */
  keep({ shop, day, total, cut, items }: Read, list: PriceList, today: string): number {
    const sum = items.reduce((sum, item) => sum + item.paid, 0);
    if (cut || !day || Math.abs(sum - total) > CLOSE) return 0;
    let fresh = 0;
    const done = new Set<string>();
    for (const item of items) {
      if (!canKeep(item) || done.has(item.product!.name)) continue;
      const { name } = item.product!;
      const known = this.known(name, list, today);
      // At a shop that is new for this product, another shop says what is likely
      const like = known[shop] ?? Object.values(known).sort((a, b) => (a.day < b.day ? 1 : -1))[0];
      if (like && (item.price * 2 < like.price || item.price > like.price * 2)) continue;
      if ((!known[shop] || known[shop].old) && !isOld(day, today)) fresh++;
      this.put(name, shop, item.price, day);
      done.add(name);
    }
    return fresh;
  }

  /** Counts a photo, or says no when this code or everybody together had enough for today. */
  takePhoto(code: string, today: string, perCode: number, perDay: number): boolean {
    // Only today's count is needed
    this.db.query('DELETE FROM photos WHERE day <> $today').run({ today });
    const { mine, all } = this.db.query('SELECT COALESCE(SUM(sent), 0) AS "all", COALESCE(SUM(CASE WHEN code = $code THEN sent END), 0) AS mine FROM photos').get({ code }) as { mine: number; all: number };
    if (mine >= perCode || all >= perDay) return false;
    this.db.query('INSERT INTO photos VALUES ($code, $today, 1) ON CONFLICT DO UPDATE SET sent = sent + 1').run({ code, today });
    return true;
  }

  close() {
    this.db.close();
  }
}

/** Not when it was sold by weight, matches no product, or matches one that the reader was not sure of. */
const canKeep = (item: ReadItem) => item.product !== undefined && item.sure && !item.byWeight && item.price > 0;
