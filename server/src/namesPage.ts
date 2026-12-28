import { Hono, type Context } from 'hono';
import { join } from 'node:path';
import type { Book } from './book';
import { dayOf } from './days';
import type { PriceFile } from './priceFile';
import { nearest } from './product';
import { LONGEST } from './receipt';

// The owner's own page, where he checks short names. It has a port of its own, and Tailscale passes it only to his devices.

const FONT = 'fredoka-latin-wght-normal.woff2';

/** The page itself, and nothing from elsewhere. */
const ONLY = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src 'self'; img-src data:; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'";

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
    return c.json({ left: waiting.length, automatic: book.automatics, undo: book.lastStep, name: name ? { ...name, near: nearest(name.guess || name.line, book.whole(file.now())) } : null });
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

  /** The names that both AIs agreed on, the newest first. */
  app.get('/automatic', c => {
    book.settle(file.now(), dayOf(now()));
    return c.json(book.automatic());
  });
  app.post('/automatic/undo', async c => {
    const { shop, key } = ((await c.req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
    if (typeof shop !== 'string' || typeof key !== 'string') return c.body(null, 400);
    book.undoAutomatic(shop, key);
    return state(c);
  });

  app.notFound(c => c.body(null, 404));
  app.onError((_, c) => c.body(null, 500));
  return app;
}
