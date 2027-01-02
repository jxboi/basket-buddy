import { Hono, type Context } from 'hono';
import { cors } from 'hono/cors';
import { addressOf, type Accounts } from './accounts';
import type { Book, NewLine } from './book';
import { dayOf } from './days';
import type { Mail } from './mail';
import type { Places } from './map';
import { agree, agreeAtOnce } from './naming';
import type { PriceFile, PriceList } from './priceFile';
import { ReaderError } from './openrouter';
import { BadAnswer, check, type Ask, type Reader } from './receipt';
import type { Second } from './second';
import type { Settings } from './settings';
import { bothSay, checkShelf, noSize, whereFrom, type Label } from './shelf';
import type { Where } from '../../src/shopLine';

export const BIGGEST = 8 * 1024 * 1024;
/** The most an account can keep, in bytes. A receipt takes about 2 KB. */
const MOST_KEPT = 4 * 1024 * 1024;
/** How long reading may take, in milliseconds. */
const PATIENCE = 30_000;
/** How long the phone waits for the names of new lines, in milliseconds. With the places of the shops it stays under 5 seconds. */
const FOR_NAMES = 3_800;
/** The app gives up soon after its answer is due, so it gets one before that. */
const TO_ANSWER = 2_000;
/** How long the labels of a shelf wait for the shop, in milliseconds. The app remembers a shop for as long. */
const FOR_SHOP = 3_600_000;

interface Parts {
  settings: Pick<Settings, 'codes' | 'perCode' | 'perDay' | 'shelves' | 'app' | 'reader' | 'nearKm'>;
  file: Pick<PriceFile, 'now'>;
  book: Book;
  places: Pick<Places, 'find'>;
  reader: Reader;
  /** Null when there is none, and new names then wait. */
  second?: Second | null;
  /** Null without a mailbox to send codes from. Then there are no accounts. */
  accounts?: { book: Accounts; mail: Mail } | null;
  now?: () => Date;
  /** Only ever gets what happened and how long it took: no photo, no code, and nothing from the receipt. */
  say?: (text: string) => void;
  patience?: number;
  forShop?: number;
}

/** What was read on a photo of a shelf, without the photo. It is only in memory, until somebody says the shop. */
interface Read {
  code: string;
  labels: Label[];
  seen: number;
  /** For the log: how many were left out, and why. */
  out: string;
  /** The day of the photo. */
  today: string;
  /** What is left for the names, in milliseconds. The time that somebody takes to type does not count. */
  forNames: number;
  fake: string | undefined;
}

/** What it is, from its first bytes. What the sender calls it does not count. */
export function kindOf(bytes: Uint8Array): string | null {
  const starts = (at: number, ...wanted: number[]) => wanted.every((byte, i) => bytes[at + i] === byte);
  if (starts(0, 0xff, 0xd8, 0xff)) return 'image/jpeg';
  if (starts(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return 'image/png';
  if (starts(0, 0x52, 0x49, 0x46, 0x46) && starts(8, 0x57, 0x45, 0x42, 0x50)) return 'image/webp';
  return null;
}

/** Wrong codes from one address in an hour. After that it gets no answer for the rest of the hour, not even with a right one. */
const GUESSES = 10;
const HOUR = 3_600_000;

/** For the log: how many for each reason, such as " (9 no size, 1 not clear)". */
const counted = (reasons: Record<string, number>) => {
  const all = Object.entries(reasons).map(([why, n]) => `${n} ${why}`).join(', ');
  return all && ` (${all})`;
};

const isLocal = (origin: string) => /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin);

export function serverApp({ settings, file, book, places, reader, second = null, accounts = null, now = () => new Date(), say = () => {}, patience = PATIENCE, forShop = FOR_SHOP }: Parts) {
  const app = new Hono();
  const mayUse = (origin: string) => origin === settings.app || isLocal(origin);

  // A browser names the page that asks. Other pages get nothing.
  app.use(async (c, next) => {
    const origin = c.req.header('Origin');
    if (origin !== undefined && !mayUse(origin)) return c.body(null, 403);
    c.header('Cache-Control', 'no-store');
    return next();
  });
  app.use(cors({ origin: origin => (mayUse(origin) ? origin : null), allowHeaders: ['Authorization', 'Content-Type', 'X-Account', 'X-Shop'], allowMethods: ['GET', 'POST', 'PUT', 'DELETE'], maxAge: 86_400 }));

  // Only in memory. Tailscale says who asks, and replaces what the sender claims.
  const wrong = new Map<string, { times: number; until: number }>();
  /** The code, 401 for one that is not known, or 503 after too many of those. */
  const enter = (c: Context): string | 401 | 503 => {
    const from = c.req.header('X-Forwarded-For') ?? '';
    const time = now().getTime();
    const before = wrong.get(from);
    const times = before && before.until > time ? before.times : 0;
    if (times >= GUESSES) return 503;
    const header = c.req.header('Authorization');
    const code = codeOf(header);
    if (code) return code;
    if (header) {
      for (const [address, { until }] of wrong) if (until <= time) wrong.delete(address);
      wrong.set(from, { times: times + 1, until: times ? before!.until : time + HOUR });
      if (times + 1 === GUESSES) say('Too many wrong codes from one address, so it has to wait an hour');
    }
    return 401;
  };
  const codeOf = (header: string | undefined) => {
    // The app sends it encoded, because a header can only have simple letters
    const sent = header?.replace(/^Bearer /, '');
    return settings.codes.find(code => code === sent || encodeURIComponent(code) === sent) ?? null;
  };

  /** With a code it also says whether that one is known, so that an invite link can be checked without a photo. */
  app.get('/health', c => {
    const code = c.req.header('Authorization') === undefined ? '' : enter(c);
    if (typeof code === 'number') return c.body(null, code);
    return c.json({ ok: true, ...(accounts && { accounts: true }), ...(settings.shelves && { shelves: true }) });
  });

  /** The names of new lines. It never fails, and what comes too late for the phone counts from the next photo on. Says whether the second AI broke. */
  const nameLines = async (shop: string | null, lines: NewLine[], list: PriceList, today: string, fake: string | undefined): Promise<boolean> => {
    if (!lines.length || !second || shop === null) return false;
    const whole = book.whole(list);
    const started = performance.now();
    const took = () => `${((performance.now() - started) / 1000).toFixed(1)} s`;
    try {
      // Only the labels on a shelf say whether they never have a size
      const shelf = lines.some(({ sizeless }) => sizeless !== undefined);
      const { named, trouble } = await (shelf ? agreeAtOnce : agree)({ shop, lines, second, list: whole, fake, signal: AbortSignal.timeout(PATIENCE) });
      lines.forEach((line, i) => {
        const { product } = named[i]!;
        if (product !== undefined) book.setNamed(shop, line, product, list, today);
      });
      const reasons: Record<string, number> = {};
      for (const { product, why } of named) if (product === null) reasons[why] = (reasons[why] ?? 0) + 1;
      if (trouble) say(`The second AI did not name every new line, ${took()}: ${reason(trouble)}`);
      else say(`New names: ${named.filter(n => n.product).length} known, ${named.filter(n => n.product === null).length} left out${counted(reasons)}, ${took()}`);
      return trouble !== undefined;
    } catch (error) {
      say(`New names could not be kept, ${took()}: ${reason(error)}`);
      return true;
    }
  };

  /** What both kinds of photos have in common: who may send one, what it is, how many there were today, and what happens when it goes wrong. */
  const withPhoto = async (c: Context, work: (ask: Omit<Ask, 'list'> & { list: PriceList; code: string; today: string; since: () => number; took: () => string; left: AbortSignal }) => Promise<Response>) => {
    const code = enter(c);
    if (typeof code === 'number') return c.body(null, code);

    if (Number(c.req.header('Content-Length') ?? 0) > BIGGEST) return c.json({ problem: 'too-big' }, 413);
    const bytes = new Uint8Array(await c.req.arrayBuffer());
    if (bytes.length > BIGGEST) return c.json({ problem: 'too-big' }, 413);
    const type = kindOf(bytes);
    if (!type) return c.json({ problem: 'not-a-photo' }, 415);

    const today = dayOf(now());
    const fake = settings.reader === 'fake' ? c.req.query('fake') : undefined;
    if (fake === 'too-many' || !book.takePhoto(code, today, settings.perCode, settings.perDay)) {
      say('A photo was refused: enough for today');
      return c.json({ problem: 'too-many' }, 429);
    }

    const started = performance.now();
    const since = () => performance.now() - started;
    const took = () => `${(since() / 1000).toFixed(1)} s`;
    const left = c.req.raw.signal;
    try {
      const list = file.now();
      book.settle(list, today);
      return await work({ photo: { bytes, type }, list, code, fake, today, since, took, left, signal: AbortSignal.any([left, AbortSignal.timeout(patience)]) });
    } catch (error) {
      say(`A photo could not be read, ${took()}: ${reason(error, left)}`);
      return c.json({ problem: 'failed' }, 502);
    }
  };

  app.post('/receipts', c => withPhoto(c, async ({ photo, list, fake, signal, today, since, took, left }) => {
    const whole = book.whole(list);
    const { answer } = await reader({ photo, list: whole, fake, signal });
    const read = check(answer, whole, today);
    if (typeof read === 'string') {
      say(`A photo was ${read}, ${took()}`);
      return c.json({ problem: read });
    }
    const wait = Math.min(FOR_NAMES, patience - TO_ANSWER - since());
    await Promise.race([nameLines(read.shop, book.unnamed(read, book.whole(list)), list, today, fake), Bun.sleep(Math.max(0, wait))]);
    if (read.postal !== null && book.needsPlace(read, book.whole(list))) book.addBranch(read.shop ?? '', read.postal);
    await places.find(book.placesFor(read, list, today), today);
    // Whoever has left sends the photo again, and its prices should be new then
    left.throwIfAborted();
    const newPrices = book.learn(read, list, today);
    say(`A${read.cut ? ' cut-off' : ''} receipt with ${read.items.length} items, ${took()}`);
    return c.json(book.answer(read, newPrices, list, today, settings.nearKm));
  }));

  if (settings.shelves) {
    /** To suggest while somebody types the shop. */
    app.get('/shops', c => {
      const code = enter(c);
      return typeof code === 'number' ? c.body(null, code) : c.json({ shops: book.shelves(dayOf(now())) });
    });

    const waiting = new Map<string, Read>();
    const keep = (read: Read) => {
      const id = crypto.randomUUID();
      waiting.set(id, read);
      setTimeout(() => waiting.delete(id), forShop).unref();
      return id;
    };

    /** The names and the prices, once the shop is known. */
    const finish = async (c: Context, typed: Where, { labels, seen, out, today, forNames, fake }: Read, onSaved = () => {}) => {
      const started = performance.now();
      const left = c.req.raw.signal;
      const list = file.now();
      const where = book.known(typed);
      // A new shelf has only new names, so the phone waits for them as long as it can
      const late = Bun.sleep(Math.max(0, forNames)).then(() => true);
      const missing = await Promise.race([nameLines(where.shop, book.unnamedLabels(where.shop, labels, list), list, today, fake), late]);
      // Whoever has left, or taps "Change", did not mean this shop
      left.throwIfAborted();
      onSaved();
      const shelf = book.learnShelf(where, labels, list, today);
      say(`A shelf with ${seen} labels seen, ${labels.length} clear${out}, ${shelf.items.length} known, ${shelf.added} prices added, ${((performance.now() - started) / 1000).toFixed(1)} s after the shop`);
      // Going closer would not help, and the same photo can be read a moment later
      if (missing && !shelf.items.length) return c.json({ problem: 'failed' }, 502);
      // A name without its size says nothing, and the next photo can show it
      if (shelf.unknown === labels.length && noSize(labels)) return c.json({ problem: 'no-size' });
      return c.json(book.answerShelf(where, shelf, list, today, settings.nearKm));
    };

    /** Reads the labels. The shop can come along, as from earlier versions of the app, or later. */
    app.post('/shelves', async c => {
      const header = c.req.header('X-Shop');
      const typed = header === undefined ? null : whereFrom(header, file.now());
      if (header !== undefined && !typed) return c.json({ problem: 'no-shop' }, 400);
      return withPhoto(c, async ({ photo, list, code, fake, signal, today, since, took, left }) => {
        const whole = book.whole(list);
        // Each look makes other mistakes, so only what both say counts
        const looks = await Promise.all([false, true].map(again => reader({ photo, list: whole, fake, signal, shelf: today, again })));
        const [one, two] = looks.map(({ answer }) => checkShelf(answer, whole, today));
        const { labels, seen, reasons, problem } = bothSay(one!, two!);
        const out = counted(reasons);
        if (problem) {
          say(`A shelf brought nothing (${problem}): ${seen} labels seen, 0 clear${out}, ${took()}`);
          return c.json({ problem });
        }
        left.throwIfAborted();
        const read: Read = { code, labels, seen, out, today, fake, forNames: patience - TO_ANSWER - since() };
        if (typed) return finish(c, typed, read);
        say(`A shelf was read: ${seen} labels seen, ${labels.length} clear, ${took()}`);
        return c.json({ waiting: keep(read) });
      });
    });

    /** The shop of a shelf that was read. Until its prices are saved, another shop can still come. */
    app.post('/shelves/:id', async c => {
      const code = enter(c);
      if (typeof code === 'number') return c.body(null, code);
      const id = c.req.param('id');
      const read = waiting.get(id);
      if (read?.code !== code) return c.json({ problem: 'gone' }, 404);
      const typed = whereFrom(c.req.header('X-Shop'), file.now());
      if (!typed) return c.json({ problem: 'no-shop' }, 400);
      try {
        return await finish(c, typed, read, () => {
          if (!waiting.delete(id)) throw new Error('Saved already');
        });
      } catch (error) {
        say(`A shelf was not saved: ${reason(error, c.req.raw.signal)}`);
        return c.json({ problem: 'failed' }, 502);
      }
    });
  }

  if (accounts) accountRoutes(accounts);
  function accountRoutes({ book: people, mail }: NonNullable<typeof accounts>) {
    const tokenOf = (c: Context) => c.req.header('X-Account') ?? '';
    const signedOut = (c: Context) => c.json({ problem: 'signed-out' }, 403);
    /** What was sent, or null when it is too big or not what the app sends. */
    const bodyOf = async (c: Context): Promise<Record<string, unknown> | null> => {
      if (Number(c.req.header('Content-Length') ?? 0) > MOST_KEPT) return null;
      const text = await c.req.text();
      if (text.length > MOST_KEPT) return null;
      try {
        const body = JSON.parse(text);
        return typeof body === 'object' && body !== null ? body : null;
      } catch {
        return null;
      }
    };

    app.post('/account/code', async c => {
      const invite = enter(c);
      if (typeof invite === 'number') return c.body(null, invite);
      const to = addressOf((await bodyOf(c))?.email);
      if (!to) return c.json({ problem: 'not-an-address' }, 400);
      const code = people.newCode(to, invite, now());
      if (!code) {
        say('A code was refused: enough for now');
        return c.json({ problem: 'too-many' }, 429);
      }
      try {
        await mail(to, code);
      } catch (error) {
        // Its message can have the address in it
        say(`A code could not be sent: ${(error as { code?: string }).code ?? 'unknown'}`);
        return c.json({ problem: 'failed' }, 502);
      }
      say('A code was sent');
      return c.body(null, 204);
    });

    app.post('/account/sign-in', async c => {
      const invite = enter(c);
      if (typeof invite === 'number') return c.body(null, invite);
      const body = await bodyOf(c);
      const address = addressOf(body?.email);
      if (!address || typeof body?.code !== 'string') return c.json({ problem: 'wrong' }, 400);
      const found = people.signIn(address, body.code, now());
      return typeof found === 'string' ? c.json({ problem: found }, 400) : c.json(found);
    });

    app.get('/account', c => {
      const invite = enter(c);
      if (typeof invite === 'number') return c.body(null, invite);
      const kept = people.read(tokenOf(c));
      return kept ? c.json(kept) : signedOut(c);
    });

    app.put('/account', async c => {
      const invite = enter(c);
      if (typeof invite === 'number') return c.body(null, invite);
      const body = await bodyOf(c);
      if (typeof body?.data !== 'string' || !Number.isInteger(body.version)) return c.json({ problem: 'failed' }, 400);
      const done = people.keep(tokenOf(c), body.data, body.version as number);
      return done ? c.json(done.now, done.kept ? 200 : 409) : signedOut(c);
    });

    // These two need no invite: whoever lost theirs can still take everything away
    app.delete('/account/phone', c => {
      people.signOut(tokenOf(c));
      return c.body(null, 204);
    });
    app.delete('/account', c => {
      people.remove(tokenOf(c));
      return c.body(null, 204);
    });
  }

  app.notFound(c => c.body(null, 404));
  app.onError((_, c) => c.json({ problem: 'failed' }, 500));
  return app;
}

/** Only words of our own. An error from elsewhere could repeat something from the receipt. */
function reason(error: unknown, left?: AbortSignal) {
  if (left?.aborted) return 'the app stopped waiting';
  if (error instanceof ReaderError) return error.message;
  if (error instanceof BadAnswer) return `the answer was in the wrong shape (${error.message})`;
  if (error instanceof Error && error.name === 'TimeoutError') return 'no answer in time';
  return error instanceof Error ? error.name : 'unknown';
}
