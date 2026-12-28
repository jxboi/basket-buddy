import { Hono, type Context } from 'hono';
import { cors } from 'hono/cors';
import type { Book } from './book';
import { dayOf } from './days';
import type { Places } from './map';
import { agree } from './naming';
import type { PriceFile, PriceList } from './priceFile';
import { ReaderError } from './openrouter';
import { BadAnswer, check, type Read, type Reader } from './receipt';
import type { Second } from './second';
import type { Settings } from './settings';

export const BIGGEST = 8 * 1024 * 1024;
/** How long reading may take, in milliseconds. */
const PATIENCE = 30_000;
/** How long the phone waits for the names of new lines, in milliseconds. With the places of the shops it stays under 5 seconds. */
const FOR_NAMES = 3_800;
/** The app gives up soon after its answer is due, so it gets one before that. */
const TO_ANSWER = 2_000;

interface Parts {
  settings: Pick<Settings, 'codes' | 'perCode' | 'perDay' | 'app' | 'reader' | 'nearKm'>;
  file: Pick<PriceFile, 'now'>;
  book: Book;
  places: Pick<Places, 'find'>;
  reader: Reader;
  /** Null when there is none, and new names then wait. */
  second?: Second | null;
  now?: () => Date;
  /** Only ever gets what happened and how long it took: no photo, no code, and nothing from the receipt. */
  say?: (text: string) => void;
  patience?: number;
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

const isLocal = (origin: string) => /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin);

export function serverApp({ settings, file, book, places, reader, second = null, now = () => new Date(), say = () => {}, patience = PATIENCE }: Parts) {
  const app = new Hono();
  const mayUse = (origin: string) => origin === settings.app || isLocal(origin);

  // A browser names the page that asks. Other pages get nothing.
  app.use(async (c, next) => {
    const origin = c.req.header('Origin');
    if (origin !== undefined && !mayUse(origin)) return c.body(null, 403);
    c.header('Cache-Control', 'no-store');
    return next();
  });
  app.use(cors({ origin: origin => (mayUse(origin) ? origin : null), allowHeaders: ['Authorization', 'Content-Type'], allowMethods: ['GET', 'POST'], maxAge: 86_400 }));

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
    return c.json({ ok: true });
  });

  /** The names of new lines. It never fails, and what comes too late for the phone counts from the next receipt on. */
  const nameLines = async (read: Read, list: PriceList, today: string, fake: string | undefined) => {
    const whole = book.whole(list);
    const lines = book.unnamed(read, whole);
    if (!lines.length || !second || read.shop === null) return;
    const started = performance.now();
    const took = () => `${((performance.now() - started) / 1000).toFixed(1)} s`;
    try {
      const { named, trouble } = await agree({ shop: read.shop, lines, second, list: whole, fake, signal: AbortSignal.timeout(PATIENCE) });
      lines.forEach((line, i) => {
        const { product } = named[i]!;
        if (product !== undefined) book.setNamed(read.shop!, line, product, list, today);
      });
      if (trouble) say(`The second AI did not name every new line, ${took()}: ${reason(trouble)}`);
      else say(`New names: ${named.filter(n => n.product).length} known, ${named.filter(n => n.product === null).length} left out, ${took()}`);
    } catch (error) {
      say(`New names could not be kept, ${took()}: ${reason(error)}`);
    }
  };

  app.post('/receipts', async c => {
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
    const took = () => `${((performance.now() - started) / 1000).toFixed(1)} s`;
    const left = c.req.raw.signal;
    try {
      const list = file.now();
      book.settle(list, today);
      const whole = book.whole(list);
      const { answer } = await reader({ photo: { bytes, type }, list: whole, fake, signal: AbortSignal.any([left, AbortSignal.timeout(patience)]) });
      const read = check(answer, whole, today);
      if (typeof read === 'string') {
        say(`A photo was ${read}, ${took()}`);
        return c.json({ problem: read });
      }
      const wait = Math.min(FOR_NAMES, patience - TO_ANSWER - (performance.now() - started));
      await Promise.race([nameLines(read, list, today, fake), Bun.sleep(Math.max(0, wait))]);
      if (read.postal !== null && book.needsPlace(read, book.whole(list))) book.addBranch(read.shop ?? '', read.postal);
      await places.find(book.placesFor(read, list, today), today);
      // Whoever has left sends the photo again, and its prices should be new then
      left.throwIfAborted();
      const newPrices = book.learn(read, list, today);
      say(`A${read.cut ? ' cut-off' : ''} receipt with ${read.items.length} items, ${took()}`);
      return c.json(book.answer(read, newPrices, list, today, settings.nearKm));
    } catch (error) {
      say(`A photo could not be read, ${took()}: ${reason(error, left)}`);
      return c.json({ problem: 'failed' }, 502);
    }
  });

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
