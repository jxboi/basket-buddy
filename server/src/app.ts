import { Hono, type Context } from 'hono';
import { cors } from 'hono/cors';
import type { Answer } from '../../src/answer';
import type { Book } from './book';
import { dayOf } from './days';
import type { PriceFile } from './priceFile';
import { ReaderError } from './openrouter';
import { BadAnswer, check, type Read, type Reader } from './receipt';
import type { Settings } from './settings';

export const BIGGEST = 8 * 1024 * 1024;
/** How long reading may take, in milliseconds. */
const PATIENCE = 30_000;

interface Parts {
  settings: Pick<Settings, 'codes' | 'perCode' | 'perDay' | 'app' | 'reader'>;
  file: Pick<PriceFile, 'now'>;
  book: Book;
  reader: Reader;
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

export function serverApp({ settings, file, book, reader, now = () => new Date(), say = () => {}, patience = PATIENCE }: Parts) {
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
      const { answer } = await reader({ photo: { bytes, type }, list, fake, signal: AbortSignal.any([left, AbortSignal.timeout(patience)]) });
      const read = check(answer, list, today);
      if (typeof read === 'string') {
        say(`A photo was ${read}, ${took()}`);
        return c.json({ problem: read });
      }
      // Whoever has left sends the photo again, and its prices should be new then
      left.throwIfAborted();
      const newPrices = book.keep(read, list, today);
      say(`A${read.cut ? ' cut-off' : ''} receipt with ${read.items.length} items, ${took()}`);
      const products = new Set(read.items.flatMap(item => item.product?.name ?? []));
      return c.json(answerFor(read, newPrices, Object.fromEntries([...products].map(name => [name, book.known(name, list, today)]))));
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
function reason(error: unknown, left: AbortSignal) {
  if (left.aborted) return 'the app stopped waiting';
  if (error instanceof ReaderError) return error.message;
  if (error instanceof BadAnswer) return `the answer was in the wrong shape (${error.message})`;
  if (error instanceof Error && error.name === 'TimeoutError') return 'no answer in time';
  return error instanceof Error ? error.name : 'unknown';
}

const answerFor = ({ shop, day, total, cut, items }: Read, newPrices: number, prices: Answer['prices']): Answer => ({
  shop, day, total, ...(cut && { cut }), newPrices, prices,
  items: items.map(({ line, product, quantity, price, paid, sure }) => ({
    line, product: product?.name ?? null, picture: product?.picture ?? null, quantity, price, paid, sure: product !== undefined && sure,
  })),
});
