import { join } from 'node:path';

export interface Settings {
  reader: 'openrouter' | 'fake';
  key: string;
  model: string;
  /** The one model that reads shelves, and names what is on them by itself. */
  shelfModel: string;
  /** The second opinion about short names on receipts. Empty for none. */
  namesModel: string;
  /** Only providers that keep nothing at all. */
  zdr: boolean;
  codes: string[];
  perCode: number;
  perDay: number;
  /** Testers can snap the price labels on a shelf. */
  shelves: boolean;
  /** The address of the app, as a browser sends it. */
  app: string;
  port: number;
  /** Where the owner's page for the short names is. */
  namesPort: number;
  /** A shop further away than this is far. */
  nearKm: number;
  /** The account at the map service. Without one, tips do not say how far a shop is. */
  map: { email: string; password: string } | null;
  /** The mailbox that sends the codes for signing in. Without one there are no accounts. */
  mail: { host: string; port: number; user: string; password: string } | null;
  /** The folder with the prices. */
  data: string;
}

/** The folder of the server, wherever it is started from. */
export const HOME = join(import.meta.dir, '..');

function whole(name: string, text: string | undefined, usual: number): number {
  if (!text?.trim()) return usual;
  const n = Number(text);
  if (!Number.isInteger(n) || n < 1) throw new Error(`${name} in .env is not a whole number above 0`);
  return n;
}

/** Where the app is, as a browser names it. */
function site(text: string): string {
  const url = URL.canParse(text) ? new URL(text) : null;
  if (url?.protocol !== 'https:' && url?.protocol !== 'http:') throw new Error('APP in .env is not an address such as https://jxboi.github.io');
  return url.origin;
}

/** Reads the settings, and says in plain words what is wrong with them. */
export function settingsFrom(env: Record<string, string | undefined>): Settings {
  const text = (name: string, usual: string) => env[name]?.trim() || usual;
  const reader = text('READER', 'openrouter');
  if (reader !== 'openrouter' && reader !== 'fake') throw new Error('READER in .env is "openrouter" or "fake"');
  const fake = reader === 'fake';
  const zdr = text('ZDR', 'on');
  if (zdr !== 'on' && zdr !== 'off') throw new Error('ZDR in .env is "on" or "off"');
  const shelves = text('SHELVES', fake ? 'on' : 'off');
  if (shelves !== 'on' && shelves !== 'off') throw new Error('SHELVES in .env is "on" or "off"');
  const key = text('OPENROUTER_API_KEY', '');
  if (!fake && !key) throw new Error('OPENROUTER_API_KEY is missing in .env. To try without a key: READER=fake bun start');
  const port = whole('PORT', env.PORT, 3000);
  if (port > 65_535) throw new Error('PORT in .env is above 65535');
  const namesPort = whole('NAMES_PORT', env.NAMES_PORT, 3001);
  if (namesPort > 65_535) throw new Error('NAMES_PORT in .env is above 65535');
  if (namesPort === port) throw new Error('PORT and NAMES_PORT in .env are the same. The page for the names needs a port of its own');
  const nearKm = Number(text('NEAR_KM', '2'));
  if (!(nearKm > 0)) throw new Error('NEAR_KM in .env is not a number above 0');
  const [email, password] = [text('ONEMAP_EMAIL', ''), text('ONEMAP_PASSWORD', '')];
  if (!email !== !password) throw new Error('ONEMAP_EMAIL and ONEMAP_PASSWORD in .env belong together. Fill in both or none');
  // Google shows an app password in groups of four
  const [mailUser, mailPassword] = [text('MAIL_USER', ''), text('MAIL_PASSWORD', '').replace(/\s/g, '')];
  if (!mailUser !== !mailPassword) throw new Error('MAIL_USER and MAIL_PASSWORD in .env belong together. Fill in both or none');
  const mailPort = whole('MAIL_PORT', env.MAIL_PORT, 465);
  if (mailPort > 65_535) throw new Error('MAIL_PORT in .env is above 65535');
  // The fake reader keeps invented prices, so they always have a folder of their own
  const data = text('DATA', join(HOME, 'data'));
  return {
    reader,
    key,
    model: text('MODEL', 'google/gemini-3.5-flash-lite'),
    shelfModel: text('SHELF_MODEL', 'google/gemini-4-hydrogen'),
    // Left out is not the same as empty: an .env from before does not have it yet
    namesModel: text('NAMES_MODEL', env.NAMES_MODEL === undefined ? 'anthropic/claude-haiku-5.5' : ''),
    zdr: zdr === 'on',
    // The fake reader costs nothing, so it has a code that everybody may know
    codes: text('CODES', fake ? 'test' : '').split(',').map(code => code.trim()).filter(Boolean),
    perCode: whole('PER_CODE', env.PER_CODE, 20),
    perDay: whole('PER_DAY', env.PER_DAY, 100),
    shelves: shelves === 'on',
    app: site(text('APP', 'https://jxboi.github.io')),
    port,
    namesPort,
    nearKm,
    map: email && !fake ? { email, password } : null,
    mail: mailUser && !fake ? { host: text('MAIL_HOST', 'smtp.gmail.com'), port: mailPort, user: mailUser, password: mailPassword } : null,
    data: fake ? join(data, 'fake') : data,
  };
}
