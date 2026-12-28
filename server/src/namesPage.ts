import { Hono, type Context } from 'hono';
import { join } from 'node:path';
import type { Book } from './book';
import { dayOf } from './days';
import type { PriceFile, PriceList } from './priceFile';

// The owner's own page, where he approves short names. It has a port of its own, and Tailscale passes it only to his devices.

const FONT = 'fredoka-latin-wght-normal.woff2';
const LONGEST = 60;

/** The page itself, and nothing from elsewhere. */
const ONLY = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src 'self'; img-src data:; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'";

/** Pairs of letters, to see how much two names have in common. */
const pairs = (text: string) => {
  const plain = text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  return new Set(Array.from({ length: Math.max(0, plain.length - 1) }, (_, i) => plain.slice(i, i + 2)));
};

/** The products that look most like it. */
export function nearest(name: string, list: PriceList, count = 3): string[] {
  const mine = pairs(name);
  const alike = (other: string) => {
    const theirs = pairs(other);
    return [...theirs].filter(pair => mine.has(pair)).length / (mine.size + theirs.size || 1);
  };
  return list.products.map(p => ({ name: p.name, score: alike(p.name) })).sort((a, b) => b.score - a.score).slice(0, count).map(p => p.name);
}

const isMine = (host: string) => {
  const name = host.replace(/:\d+$/, '');
  return ['localhost', '127.0.0.1', '[::1]'].includes(name) || name.endsWith('.ts.net');
};

export function namesApp({ file, book, now = () => new Date() }: { file: Pick<PriceFile, 'now'>; book: Book; now?: () => Date }) {
  const app = new Hono();

  app.use(async (c, next) => {
    const host = c.req.header('Host') ?? new URL(c.req.url).host;
    // Funnel is open to everybody. An unknown name can be a website that pretends to be this computer.
    if (c.req.header('Tailscale-Funnel-Request') !== undefined || !isMine(host)) return c.body(null, 403);
    // A browser says which page sends a change, and only this one may
    if (c.req.method !== 'GET' && ![`https://${host}`, `http://${host}`].includes(c.req.header('Origin') ?? '')) return c.body(null, 403);
    c.header('Cache-Control', 'no-store');
    c.header('Content-Security-Policy', ONLY);
    c.header('X-Content-Type-Options', 'nosniff');
    c.header('Referrer-Policy', 'no-referrer');
    return next();
  });

  const state = (c: Context) => {
    book.settle(file.now(), dayOf(now()));
    const waiting = book.waiting();
    const name = waiting[0];
    return c.json({ left: waiting.length, undo: book.lastStep, name: name ? { ...name, near: nearest(name.guess || name.line, book.whole(file.now())) } : null });
  };

  app.get('/', async c => c.html(await Bun.file(join(import.meta.dir, 'names.html')).text()));
  app.get(`/${FONT}`, () => new Response(Bun.file(Bun.fileURLToPath(import.meta.resolve(`@fontsource-variable/fredoka/files/${FONT}`))), { headers: { 'Cache-Control': 'max-age=604800' } }));
  app.get('/names', state);

  /** `product` is the approved name, or null to skip. A name that was decided meanwhile stays as it is. */
  app.post('/names', async c => {
    const { shop, key, product } = ((await c.req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
    const name = typeof product === 'string' ? product.replace(/\s+/g, ' ').trim().slice(0, LONGEST) : product;
    if (typeof shop !== 'string' || typeof key !== 'string' || !(name === null || (typeof name === 'string' && name))) return c.body(null, 400);
    book.decide(shop, key, name, file.now(), dayOf(now()));
    return state(c);
  });
  /** `step` is the one that the page showed. When the answer to an undo got lost, a second tap must not take back another. */
  app.post('/undo', async c => {
    const { step } = ((await c.req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
    book.undo(step);
    return state(c);
  });

  app.notFound(c => c.body(null, 404));
  app.onError((_, c) => c.body(null, 500));
  return app;
}
