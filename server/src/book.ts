import { Database } from 'bun:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type { Answer, Known, ShelfAnswer } from '../../src/answer';
import { isOld } from './days';
import { inSteps, metres, type Point } from './map';
import type { PriceList, Product } from './priceFile';
import { byOtherName, keyOf } from './product';
import type { Read } from './receipt';
import type { Label } from './shelf';
import { lineOf, plain, type Where } from '../../src/shopLine';
import type { PictureId } from '../../src/data';

// The rules in here are drawn in docs/logic.md. Change that page in the same commit.

/** The items may miss the total by this much, in cents. Shops round to 5 cents. */
const CLOSE = 5;

/** It charges the same at every branch, so its prices are kept without a place. */
const SAME_EVERYWHERE = 'FairPrice';

/** Why a price is only for history. */
type Doubt = 'no day' | 'too old' | 'cut off' | 'wrong total' | 'deal' | 'odd price';

/** A price as it was on a receipt. `day` is empty when the receipt had none, and `postal` when it had no address. */
interface Seen {
  shop: string;
  postal: string;
  price: number;
  day: string;
  /** The day we got it. */
  got: string;
  /** What was wrong with the receipt or the line, if anything. */
  why: Doubt | '';
}

/** A price that can be recommended, wherever it comes from. */
interface Trusted {
  shop: string;
  postal: string;
  /** The mall or the street, as somebody typed it for a photo of a shelf. */
  place?: string;
  price: number;
  day: string;
}

/** What came of a photo of a shelf. */
export interface Shelf {
  /** Prices that are new, or not the ones we knew. */
  added: number;
  /** The accepted shelf observations, each product once. */
  items: { product: string; picture?: PictureId; price: number; added: boolean }[];
  /** Labels of which nobody can tell the product. */
  unknown: number;
}

interface NameRow {
  shop: string;
  key: string;
  line: string;
  /**
   * `automatic` when both AIs agreed, and `left` when they did not or the owner took it back. `waiting` is one that
   * they have not answered yet, also from before there were two. `approved` and `skipped` are the word of the owner.
   */
  state: 'waiting' | 'left' | 'automatic' | 'approved' | 'skipped';
  guess: string;
  product: string;
  seen: number;
}

/** A name that the owner has to look at. */
export interface Waiting {
  shop: string;
  key: string;
  line: string;
  guess: string;
  /** The newest price that waits with it, in cents. */
  price: number | null;
}

/** A name that both AIs agreed on. */
export interface Automatic {
  shop: string;
  key: string;
  line: string;
  product: string;
  /** The newest price that came in through it, in cents. */
  price: number | null;
}

/** A line whose name nobody has looked at yet, with what the first AI said. */
export interface NewLine {
  key: string;
  line: string;
  guess: string;
}

/** What the owner did last, with all that is needed to take it back. Only in memory, so what was skipped is gone from the disk. */
interface Step {
  id: string;
  name: NameRow;
  waited: Seen[];
  /** What was written because of it, and what stood there before. */
  wrote: { product: string; price: Seen; doubted: boolean; was: number | null }[];
}
const STEPS = 100;

/** The same product, however it was typed. A space between two digits stays, because it can part a number from a size. */
const typed = (name: string) => name.replace(/(?<!\d)\s+|\s+(?!\d)/g, '').toLowerCase();

/** One shop at one place. */
const atOf = ({ shop, postal, place = '' }: Omit<Trusted, 'price' | 'day'>) => [postal || plain(place), shop].join(' ');

/**
 * A receipt or the owner said otherwise on that day or later. Nobody knows whether a receipt is from the place
 * that was typed for the shelf, so it counts for the whole chain: its total was checked, and a label has none.
 */
const isOverruled = (shelf: Omit<Trusted, 'postal'>, checked: Trusted[]) =>
  checked.some(one => plain(one.shop) === plain(shelf.shop) && one.day >= shelf.day && one.price !== shelf.price);

/** What receipts and the owner taught, and how many photos came today. Nothing in it says who paid a price, or what was bought together. */
export class Book {
  private db: Database;
  private steps: Step[] = [];
  /** The name that came back with the last undo. It is the first one again. */
  private back: Pick<NameRow, 'shop' | 'key'> = { shop: '', key: '' };
  /** The automatic names since the start, the newest last. On the disk is only the day, so that nothing shows what was on one receipt. */
  private lately = new Set<string>();

  constructor(path: string) {
    if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
    this.db = new Database(path, { create: true, strict: true });
    // A price that is replaced leaves no trace in the file. Without a row number, not even the order they came in is kept.
    this.db.run('PRAGMA secure_delete = ON');
    const table = (name: string, columns: string, key: string) => this.db.run(`CREATE TABLE IF NOT EXISTS ${name} (${columns}, PRIMARY KEY (${key})) WITHOUT ROWID`);
    // Prices without a place, also all from before places were kept
    table('prices', 'product TEXT, shop TEXT, price INTEGER, day TEXT', 'product, shop, day');
    table('placed', 'product TEXT, shop TEXT, postal TEXT, price INTEGER, day TEXT', 'product, shop, postal, day');
    table('doubted', 'product TEXT, shop TEXT, postal TEXT, price INTEGER, day TEXT, got TEXT, why TEXT', 'product, shop, postal, day, price, got, why');
    table('names', 'shop TEXT, key TEXT, line TEXT, state TEXT, guess TEXT, product TEXT, seen INTEGER', 'shop, key');
    table('automatic', 'shop TEXT, key TEXT, day TEXT', 'shop, key');
    // Left out on a shelf, and never looked at by the owner. Only these can still get a name, when a shelf shows them again
    const first = !this.db.query("SELECT 1 FROM sqlite_master WHERE name = 'dropped'").get();
    table('dropped', 'shop TEXT, key TEXT', 'shop, key');
    // Also the prices of automatic names, so that they can be taken back with their name
    table('waiting', 'shop TEXT, key TEXT, postal TEXT, price INTEGER, day TEXT, got TEXT, why TEXT', 'shop, key, postal, day, price, got, why');
    table('branches', 'shop TEXT, postal TEXT, lat REAL, lon REAL, tried TEXT', 'shop, postal');
    // From photos of shelves. Each keeps the line of its label, so that it goes when that name is undone. `until` is the last day of an offer, or empty
    table('shelf', 'product TEXT, shop TEXT, place TEXT, price INTEGER, day TEXT, until TEXT, key TEXT', 'product, shop, place');
    table('photos', 'code TEXT, day TEXT, sent INTEGER', 'code, day');
    // Before there was a list of them. Only names that no receipt ever had are from a shelf, so the others stay as they are
    if (first) this.db.run("INSERT INTO dropped SELECT shop, key FROM names WHERE state = 'left' AND seen = 0");
  }

  // ---- Names: section 2 of docs/logic.md

  /** The price file with the products that both AIs agreed on, or that the owner approved on his page. */
  whole(list: PriceList): PriceList {
    const known = new Set(list.products.map(p => typed(p.name)));
    const approved = this.db.query("SELECT DISTINCT product FROM names WHERE state IN ('approved', 'automatic') ORDER BY product").all() as { product: string }[];
    const added = approved.filter(({ product }) => !known.has(typed(product))).map(({ product }): Product => ({ name: product, others: '', checked: '', prices: {} }));
    return { ...list, products: [...list.products, ...added] };
  }

  private nameRow(shop: string, key: string) {
    return this.db.query('SELECT * FROM names WHERE shop = $shop AND key = $key').get({ shop, key }) as NameRow | null;
  }

  /** The product that a line stands for, when we know its name. What the owner says comes first. `list` is the whole one. */
  productFor(shop: string | null, line: string, list: PriceList): Product | undefined {
    const key = keyOf(line);
    const row = shop === null ? null : this.nameRow(shop, key);
    if (row?.state === 'skipped') return undefined;
    if (row?.state === 'approved') return list.products.find(p => typed(p.name) === typed(row.product));
    return byOtherName(line, list)
      ?? (row?.state === 'automatic' ? list.products.find(p => typed(p.name) === typed(row.product)) : undefined);
  }

  /** The lines that the two AIs should name: from a shop with groceries, never by weight, and not looked at before. `list` is the whole one. */
  unnamed({ shop, groceries, foreign, items }: Read, list: PriceList): NewLine[] {
    if (shop === null || !groceries || foreign !== undefined) return [];
    const lines = new Map<string, NewLine>();
    for (const { line, guess, byWeight } of items) {
      const key = keyOf(line);
      if (byWeight || lines.has(key) || this.productFor(shop, line, list)) continue;
      if ((this.nameRow(shop, key)?.state ?? 'waiting') === 'waiting') lines.set(key, { key, line, guess });
    }
    return [...lines.values()];
  }

  /** It was left out on a shelf, and the owner has said nothing about it. */
  private isDropped({ shop, key, state }: Pick<NameRow, 'shop' | 'key' | 'state'>): boolean {
    return state === 'left' && this.db.query('SELECT 1 FROM dropped WHERE shop = $shop AND key = $key').get({ shop, key }) !== null;
  }

  /** What came of a new line: a product that both AIs mean, or null when it is left out. Whatever the owner said meanwhile stays. */
  setNamed(shop: string, { key, line, guess }: NewLine, product: string | null, list: PriceList, today: string, shelf = false) {
    this.db.transaction(() => {
      const row = this.nameRow(shop, key) ?? { shop, key, line, state: 'waiting', guess, product: '', seen: 0 };
      const all = this.whole(list);
      if ((row.state !== 'waiting' && !this.isDropped(row)) || this.productFor(shop, line, all)) return;
      if (product === null) {
        this.setName({ ...row, guess: row.guess || guess, state: 'left' });
        if (shelf) this.db.query('INSERT OR IGNORE INTO dropped VALUES ($shop, $key)').run({ shop, key });
        return;
      }
      this.db.query('DELETE FROM dropped WHERE shop = $shop AND key = $key').run({ shop, key });
      const known = all.products.find(p => typed(p.name) === typed(product))?.name ?? product;
      const waited = this.takeWaiting(shop, key);
      this.setName({ ...row, guess, state: 'automatic', product: known });
      this.db.query('INSERT OR REPLACE INTO automatic VALUES ($shop, $key, $today)').run({ shop, key, today });
      this.lately.add(`${shop} ${key}`);
      for (const price of waited) this.keepAutomatic(known, key, price, list, today);
    })();
  }

  /** The automatic names for the owner, the newest first. */
  automatic(): Automatic[] {
    const rows = this.db.query(`SELECT n.shop, n.key, n.line, n.product, (SELECT price FROM waiting w WHERE w.shop = n.shop AND w.key = n.key ORDER BY got DESC, day DESC LIMIT 1) AS price
      FROM names n LEFT JOIN automatic a ON a.shop = n.shop AND a.key = n.key WHERE state = 'automatic' ORDER BY a.day DESC, n.shop, n.key`).all() as Automatic[];
    const order = [...this.lately];
    const at = new Map(order.map((name, i) => [name, i]));
    const when = ({ shop, key }: Automatic) => at.get(`${shop} ${key}`) ?? -1;
    return rows.sort((a, b) => when(b) - when(a));
  }

  get automatics(): number {
    return (this.db.query("SELECT count(*) AS n FROM names WHERE state = 'automatic'").get() as { n: number }).n;
  }

  /** The owner takes back an automatic name. Its prices wait with it again, and it is the first one to check. */
  undoAutomatic(shop: string, key: string) {
    const name = this.nameRow(shop, key);
    if (name?.state !== 'automatic') return;
    this.db.transaction(() => {
      this.dropAutomatic(shop, key);
      this.dropShelf(shop, key);
      // It is compared again when the name is right
      this.db.query("UPDATE OR REPLACE waiting SET why = '' WHERE shop = $shop AND key = $key AND why = 'odd price'").run({ shop, key });
      this.setName({ ...name, guess: name.product, state: 'left', product: '' });
    })();
    this.back = { shop, key };
    this.steps = [];
  }

  private dropAutomatic(shop: string, key: string) {
    this.db.query('DELETE FROM automatic WHERE shop = $shop AND key = $key').run({ shop, key });
    this.lately.delete(`${shop} ${key}`);
  }

  /** What came from the shelf through a name that is taken back. */
  private dropShelf(shop: string, key: string) {
    this.db.query('DELETE FROM shelf WHERE shop = $shop AND key = $key').run({ shop, key });
  }

  /** The names that the owner can check: all that are not known. The ones that were seen most often come first. */
  waiting(): Waiting[] {
    return this.db.query(`SELECT shop, key, line, guess, (SELECT price FROM waiting w WHERE w.shop = n.shop AND w.key = n.key ORDER BY got DESC, day DESC LIMIT 1) AS price
      FROM names n WHERE state IN ('waiting', 'left') ORDER BY shop = $shop AND key = $key DESC, seen DESC, shop, key`).all({ ...this.back }) as Waiting[];
  }

  /** Names that the owner has written into the price file since: they are approved, and so are their prices. */
  settle(list: PriceList, today: string) {
    this.db.transaction(() => {
      const all = this.whole(list);
      const names = this.db.query("SELECT * FROM names WHERE state IN ('waiting', 'left', 'automatic')").all() as NameRow[];
      for (const { shop, key, line } of names) {
        const product = byOtherName(line, all);
        if (!product) continue;
        const waited = this.takeWaiting(shop, key).map(price => ({ ...price, why: price.why === 'odd price' ? '' as const : price.why }));
        this.dropAutomatic(shop, key);
        this.db.query('DELETE FROM names WHERE shop = $shop AND key = $key').run({ shop, key });
        for (const price of waited) this.keep(product.name, price, list, today);
      }
    })();
  }

  /** The prices that wait with a name, which wait no longer. */
  private takeWaiting(shop: string, key: string): Seen[] {
    const waited = this.db.query('SELECT shop, postal, price, day, got, why FROM waiting WHERE shop = $shop AND key = $key ORDER BY day').all({ shop, key }) as Seen[];
    this.db.query('DELETE FROM waiting WHERE shop = $shop AND key = $key').run({ shop, key });
    return waited;
  }

  private setName(row: NameRow) {
    this.db.query('INSERT OR REPLACE INTO names VALUES ($shop, $key, $line, $state, $guess, $product, $seen)').run({ ...row });
  }

  private wait(key: string, { shop, postal, price, day, got, why }: Seen) {
    this.db.query('INSERT OR REPLACE INTO waiting VALUES ($shop, $key, $postal, $price, $day, $got, $why)').run({ shop, key, postal, price, day, got, why });
  }

  /** The owner approves a name, or skips it when `product` is null. Its prices go on their way, or are gone. */
  decide(shop: string, key: string, product: string | null, list: PriceList, today: string): boolean {
    const name = this.nameRow(shop, key);
    if (name?.state !== 'waiting' && name?.state !== 'left') return false;
    this.db.transaction(() => {
      const all = this.whole(list);
      const known = product === null ? '' : all.products.find(p => typed(p.name) === typed(product))?.name ?? product;
      const waited = this.takeWaiting(shop, key);
      // From now on it is his, also after he takes this back
      this.db.query('DELETE FROM dropped WHERE shop = $shop AND key = $key').run({ shop, key });
      this.setName({ ...name, state: product === null ? 'skipped' : 'approved', product: known });
      const step: Step = { id: crypto.randomUUID(), name, waited, wrote: [] };
      this.steps = [...this.steps, step].slice(-STEPS);
      if (product !== null) for (const price of waited) this.keep(known, price, list, today, step);
    })();
    return true;
  }

  /** The step that can be taken back now. */
  get lastStep(): string | null {
    return this.steps.at(-1)?.id ?? null;
  }

  /** Takes back the last step, when it is still this one: the name waits again, and so do all prices that came in through it. */
  undo(id: unknown) {
    if (id !== this.lastStep) return;
    const step = this.steps.pop();
    if (!step) return;
    this.back = { shop: step.name.shop, key: step.name.key };
    this.db.transaction(() => {
      for (const { product, price, doubted, was } of step.wrote.reverse()) {
        const { shop, postal, day, got, why } = price;
        if (doubted) {
          if (was === null) this.db.query('DELETE FROM doubted WHERE product = $product AND shop = $shop AND postal = $postal AND day = $day AND price = $price AND got = $got AND why = $why').run({ product, shop, postal, day, price: price.price, got, why });
        } else if (this.priceOn(product, price) === price.price) {
          if (was !== null) this.put(product, { ...price, price: was });
          else this.remove(product, price);
        }
      }
      this.setName(step.name);
      this.dropShelf(step.name.shop, step.name.key);
      for (const price of step.waited) this.wait(step.name.key, price);
    })();
  }

  // ---- Prices: section 3 of docs/logic.md

  /** In the order of their days. Of one day the last one counts. */
  private trusted(product: string, list: PriceList, today: string): Trusted[] {
    const inFile = list.products.find(p => p.name === product);
    const checked: Trusted[] = [
      ...Object.entries(inFile?.prices ?? {}).map(([shop, price]) => ({ shop, postal: '', price, day: inFile!.checked })),
      ...(this.db.query(`SELECT shop, '' AS postal, price, day FROM prices WHERE product = $product UNION ALL SELECT shop, postal, price, day FROM placed WHERE product = $product
        UNION ALL SELECT w.shop, iif(w.shop = $everywhere, '', w.postal), w.price, w.day FROM names n JOIN waiting w ON w.shop = n.shop AND w.key = n.key WHERE n.state = 'automatic' AND n.product = $product AND w.why = '' ORDER BY day`).all({ product, everywhere: SAME_EVERYWHERE }) as Trusted[]),
    ];
    // After its last day an offer is gone, as if nobody had seen it
    const shelves = this.db.query("SELECT shop, '' AS postal, place, price, day FROM shelf WHERE product = $product AND (until = '' OR until >= $today)").all({ product, today }) as Trusted[];
    return [...shelves.filter(one => !isOverruled(one, checked)), ...checked];
  }

  private tableFor = (postal: string) => (postal ? { table: 'placed', at: ' AND postal = $postal' } : { table: 'prices', at: '' });

  private priceOn(product: string, { shop, postal, day }: Trusted): number | null {
    const { table, at } = this.tableFor(postal);
    const row = this.db.query(`SELECT price FROM ${table} WHERE product = $product AND shop = $shop AND day = $day${at}`).get({ product, shop, day, ...(postal && { postal }) }) as { price: number } | null;
    return row?.price ?? null;
  }

  private remove(product: string, { shop, postal, day }: Trusted) {
    const { table, at } = this.tableFor(postal);
    this.db.query(`DELETE FROM ${table} WHERE product = $product AND shop = $shop AND day = $day${at}`).run({ product, shop, day, ...(postal && { postal }) });
  }

  /** Keeps a price that can be recommended. */
  put(product: string, { shop, postal, price, day }: Trusted) {
    if (postal) this.db.query('INSERT OR REPLACE INTO placed VALUES ($product, $shop, $postal, $price, $day)').run({ product, shop, postal, price, day });
    else this.db.query('INSERT OR REPLACE INTO prices VALUES ($product, $shop, $price, $day)').run({ product, shop, price, day });
  }

  /** Why a price cannot be recommended, or nothing when it can. */
  private doubt(product: string, { day, why, price }: Seen, list: PriceList, today: string): Doubt | '' {
    if (!day) return 'no day';
    if (isOld(day, today)) return 'too old';
    if (why) return why;
    const like = this.trusted(product, list, today).filter(one => !isOld(one.day, today)).reduce<Trusted | null>((newest, one) => (!newest || one.day >= newest.day ? one : newest), null);
    return like && (price * 2 < like.price || price > like.price * 2) ? 'odd price' : '';
  }

  /** Keeps the price of a product with an approved name, to recommend it or only for history. Says whether it is new for its shop. */
  private keep(product: string, seen: Seen, list: PriceList, today: string, step?: Step): boolean {
    const why = this.doubt(product, seen, list, today);
    if (why) {
      const price = { ...seen, why };
      const { changes } = this.db.query('INSERT OR IGNORE INTO doubted VALUES ($product, $shop, $postal, $price, $day, $got, $why)').run({ product, ...price });
      step?.wrote.push({ product, price, doubted: true, was: changes ? null : price.price });
      return false;
    }
    const price = { ...seen, postal: seen.shop === SAME_EVERYWHERE ? '' : seen.postal };
    const fresh = !this.trusted(product, list, today).some(one => one.shop === seen.shop && !isOld(one.day, today));
    step?.wrote.push({ product, price, doubted: false, was: this.priceOn(product, price) });
    this.put(product, price);
    return fresh;
  }

  /** Keeps the price of a product with an automatic name. It stays with its name, so that both can be taken back. Says whether it is new for its shop. */
  private keepAutomatic(product: string, key: string, seen: Seen, list: PriceList, today: string): boolean {
    const why = this.doubt(product, seen, list, today);
    const fresh = !why && !this.trusted(product, list, today).some(one => one.shop === seen.shop && !isOld(one.day, today));
    // As everywhere, the last one of a day counts
    if (!why) this.db.query("DELETE FROM waiting WHERE shop = $shop AND key = $key AND postal = $postal AND day = $day AND why = ''").run({ shop: seen.shop, key, postal: seen.postal, day: seen.day });
    this.wait(key, { ...seen, why });
    return fresh;
  }

  /** Learns the names and prices of a receipt, and says how many prices are new. */
  learn({ shop, groceries, postal, foreign, day, total, cut, items }: Read, list: PriceList, today: string): number {
    if (shop === null || foreign !== undefined) return 0;
    const sum = items.reduce((sum, item) => sum + item.paid, 0);
    const wrong = cut ? 'cut off' : Math.abs(sum - total) > CLOSE ? 'wrong total' : '';
    return this.db.transaction(() => {
      const all = this.whole(list);
      let fresh = 0;
      for (const { line, guess, byWeight, deal, price } of items) {
        // Loose goods are never compared, and their line is another one each time
        if (byWeight) continue;
        const key = keyOf(line);
        const seen: Seen = { shop, postal: postal ?? '', price, day: day ?? '', got: today, why: wrong || (deal ? 'deal' : '') };
        const product = this.productFor(shop, line, all);
        const row = this.nameRow(shop, key);
        if (product && row?.state === 'automatic') {
          this.setName({ ...row, seen: row.seen + 1 });
          if (this.keepAutomatic(product.name, key, seen, list, today)) fresh++;
          continue;
        }
        const step = this.steps.find(({ name }) => name.shop === shop && name.key === key);
        if (product) {
          step?.waited.push(seen);
          if (this.keep(product.name, seen, list, today, step)) fresh++;
          continue;
        }
        if (!groceries || row?.state === 'skipped') continue;
        this.setName(row ? { ...row, guess: row.guess || guess, seen: row.seen + 1 } : { shop, key, line, state: 'waiting', guess, product: '', seen: 1 });
        this.wait(key, seen);
      }
      return fresh;
    })();
  }

  // ---- Places and tips: section 4 of docs/logic.md

  /**
   * Is it worth to know where this shop is? Yes when something on the receipt is compared now, whatever else is
   * missing on it, or can be once its name is approved. A clinic leaves nothing. `list` is the whole one.
   */
  needsPlace({ shop, groceries, foreign, items }: Read, list: PriceList): boolean {
    return foreign === undefined && ((groceries && shop !== null) || items.some(({ line, byWeight }) => !byWeight && this.productFor(shop, line, list)));
  }

  /** `shop` is empty when the receipt does not say it. */
  addBranch(shop: string, postal: string) {
    this.db.query("INSERT OR IGNORE INTO branches VALUES ($shop, $postal, NULL, NULL, '')").run({ shop, postal });
  }

  private point(postal: string): Point | null {
    return postal ? (this.db.query('SELECT lat, lon FROM branches WHERE postal = $postal AND lat IS NOT NULL').get({ postal }) as Point | null) : null;
  }

  /** The postal codes that say how far the shops on a receipt's result are: its own, and those where its products can be compared. */
  placesFor(read: Read, list: PriceList, today: string): string[] {
    const { shop, postal, foreign, items } = read;
    if (postal === null || foreign !== undefined) return [];
    const all = this.whole(list);
    const products = items.flatMap(({ line, byWeight }) => (byWeight ? [] : this.productFor(shop, line, all)?.name ?? []));
    const others = products.flatMap(product => this.newest(product, shop, list, today).filter(one => !isOld(one.day, today)).map(one => one.postal));
    return [...new Set([postal, ...others])].filter(Boolean);
  }

  unplaced(today: string): string[] {
    const rows = this.db.query('SELECT postal FROM branches GROUP BY postal HAVING max(lat) IS NULL AND max(tried) < $today').all({ today }) as { postal: string }[];
    return rows.map(({ postal }) => postal);
  }

  setTried(postal: string, today: string) {
    this.db.query('UPDATE branches SET tried = $today WHERE postal = $postal').run({ postal, today });
  }

  setPoint(postal: string, { lat, lon }: Point) {
    this.db.query('UPDATE branches SET lat = $lat, lon = $lon WHERE postal = $postal').run({ postal, lat, lon });
  }

  /** The newest price of each other shop with its place, and of each other chain without one. */
  private newest(product: string, not: string | null, list: PriceList, today: string): Trusted[] {
    const newest = new Map<string, Trusted>();
    for (const one of this.trusted(product, list, today)) {
      const at = atOf(one);
      // A receipt prints "POPULAR" where somebody typed "Popular" for a shelf
      if ((not === null || plain(one.shop) !== plain(not)) && !(newest.get(at)?.day! > one.day)) newest.set(at, one);
    }
    return [...newest.values()];
  }

  /**
   * What other shops ask for a product. Each shop with its place has one price, the newest, and each chain is
   * in `prices` with its cheapest that is not far, and in `far` with its cheapest that is.
   */
  others(product: string, from: Pick<Read, 'shop' | 'postal'>, list: PriceList, today: string, nearKm: number): { prices: Record<string, Known>; far: Record<string, Known> } {
    const here = this.point(from.postal ?? '');
    const prices: Record<string, Known> = {};
    const far: Record<string, Known> = {};
    const old: Record<string, Known> = {};
    for (const { shop, postal, place, price, day } of this.newest(product, from.shop, list, today)) {
      if (isOld(day, today)) {
        if (!old[shop] || day > old[shop].day) old[shop] = { price, day, old: true };
        continue;
      }
      const there = here && this.point(postal);
      const away = there ? inSteps(metres(here, there)) : undefined;
      const into = away !== undefined && away > nearKm * 1000 ? far : prices;
      const best = into[shop];
      if (!best || price < best.price || (price === best.price && (away ?? Infinity) < (best.away ?? Infinity))) into[shop] = { price, day, ...(away !== undefined && { away }), ...(place && { place }) };
    }
    return { prices: { ...old, ...prices }, far };
  }

  // ---- Shelves: section 6 of docs/logic.md

  /** The shop and the place in the words that we know already, so that one place does not become two. */
  known({ shop, place }: Where): Where {
    const alike = (words: string, rows: unknown[]) => (rows as { is: string }[]).find(({ is }) => plain(is) === plain(words))?.is ?? words;
    const name = alike(shop, this.db.query('SELECT shop AS "is" FROM prices UNION SELECT shop FROM placed UNION SELECT shop FROM shelf').all());
    return { shop: name, place: name === SAME_EVERYWHERE ? '' : alike(place, this.db.query('SELECT DISTINCT place AS "is" FROM shelf WHERE shop = $name').all({ name })) };
  }

  /** The shops and places of the prices from shelves that still count, to suggest them while somebody types. */
  shelves(today: string): string[] {
    const rows = this.db.query('SELECT shop, place, max(day) AS day FROM shelf GROUP BY shop, place ORDER BY shop, place').all() as (Where & { day: string })[];
    return rows.filter(({ day }) => !isOld(day, today)).map(lineOf);
  }

  /** The labels that the two AIs should name. `list` is the price file. */
  unnamedLabels(shop: string, labels: Label[], list: PriceList): NewLine[] {
    const all = this.whole(list);
    const lines = new Map<string, NewLine>();
    for (const { line, guess } of labels) {
      const key = keyOf(line);
      const row = this.nameRow(shop, key);
      if (lines.has(key) || this.productFor(shop, line, all) || (row && row.state !== 'waiting' && !this.isDropped(row))) continue;
      lines.set(key, { key, line, guess });
    }
    return [...lines.values()];
  }

  /** Keeps the prices of a shelf, and says what can be compared. */
  learnShelf({ shop, place }: Where, labels: Label[], list: PriceList, today: string): Shelf {
    return this.db.transaction(() => {
      const all = this.whole(list);
      let unknown = 0;
      const found = new Map<string, { label: Label; product: Product; clash: boolean }>();
      for (const label of labels) {
        const product = this.productFor(shop, label.line, all);
        if (!product) {
          unknown++;
          continue;
        }
        const before = found.get(product.name);
        // The same product again is one price. Two prices for it cannot both be right
        if (before) before.clash ||= before.label.price !== label.price;
        else found.set(product.name, { label, product, clash: false });
      }
      const items: Shelf['items'] = [];
      for (const { label: { line, price, until, picture }, product, clash } of found.values()) {
        if (clash) continue;
        const seen = { shop, postal: '', place, price, day: today };
        if (this.doubt(product.name, { ...seen, got: today, why: '' }, list, today)) continue;
        const key = keyOf(line);
        const shown = product.picture ?? picture;
        const item = { product: product.name, ...(shown && { picture: shown }), price, added: false };
        items.push(item);
        if (isOverruled(seen, this.trusted(product.name, list, today).filter(one => one.place === undefined))) continue;
        const now = this.newest(product.name, null, list, today).find(one => atOf(one) === atOf(seen) && !isOld(one.day, today));
        item.added = now?.price !== price;
        this.db.query('INSERT OR REPLACE INTO shelf VALUES ($product, $shop, $place, $price, $today, $until, $key)').run({ product: product.name, shop, place, price, today, until: until ?? '', key });
      }
      return { added: items.filter(item => item.added).length, items, unknown };
    })();
  }

  /** What the app gets for a shelf. */
  answerShelf(where: Where, { added, items }: Pick<Shelf, 'added' | 'items'>, list: PriceList, today: string, nearKm: number): ShelfAnswer {
    const prices = Object.fromEntries(items.map(({ product }) => [product, this.others(product, { shop: where.shop, postal: null }, list, today, nearKm).prices]));
    return { ...where, added, items: items.map(({ product, picture, price, added }) => ({ product, picture: picture ?? null, price, added })), prices };
  }

  /** What the app gets for a receipt. */
  answer(read: Read, newPrices: number, list: PriceList, today: string, nearKm: number): Answer {
    const { shop, day, total, cut, foreign } = read;
    const all = this.whole(list);
    const prices: Answer['prices'] = {};
    const far: NonNullable<Answer['far']> = {};
    const items = read.items.map(({ line, picture, byWeight, quantity, price, paid }) => {
      const product = byWeight || foreign !== undefined ? undefined : this.productFor(shop, line, all);
      if (product && !prices[product.name]) {
        const others = this.others(product.name, read, list, today, nearKm);
        prices[product.name] = others.prices;
        if (Object.keys(others.far).length) far[product.name] = others.far;
      }
      return { line, product: product?.name ?? null, picture: product?.picture ?? picture ?? null, quantity, price, paid, sure: product !== undefined };
    });
    return { shop, day, total, ...(cut && { cut }), ...(foreign !== undefined && { foreign }), newPrices, prices, far, items };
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
