import { afterAll } from 'bun:test';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Answer } from '../../src/answer';
import { Accounts } from '../src/accounts';
import { serverApp } from '../src/app';
import { Book } from '../src/book';
import { dayOf } from '../src/days';
import { fakeMap, fakePrices, fakeReader, fakeSecond } from '../src/fake';
import type { Mail } from '../src/mail';
import { Places, type Locate } from '../src/map';
import { namesApp } from '../src/namesPage';
import { readPrices } from '../src/priceFile';
import type { Reader } from '../src/receipt';
import type { Second } from '../src/second';
import { HOME } from '../src/settings';

// A server with a database of its own for each test

export const TODAY = '2026-12-28';
export const NOON = new Date('2026-12-28T12:00:00+08:00');
export const EXAMPLE = readFileSync(join(HOME, 'prices.example.csv'), 'utf8');
export const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, ...new TextEncoder().encode('SECRET PHOTO')]);
export const HEAD = 'product,size,picture,other names,checked,FairPrice,Sheng Siong,Giant\n';

const folders: string[] = [];
/** Each file of tests has to call it. */
export const cleanUp = () => afterAll(() => folders.splice(0).forEach(folder => rmSync(folder, { recursive: true, force: true })));
/** An empty folder, until the tests are over. */
export function newFolder() {
  const folder = mkdtempSync(join(tmpdir(), 'basket-server-'));
  folders.push(folder);
  return folder;
}

export function start({ reader, second = fakeSecond, now = NOON, text = fakePrices(EXAMPLE, TODAY), perCode = 20, perDay = 100, patience, forShelf, forShop, locate = fakeMap, withMail = false, shelves = false, mail, kind = 'fake' as 'fake' | 'openrouter' }: {
  reader?: Reader; second?: Second | null; now?: Date; text?: string; perCode?: number; perDay?: number; patience?: number; forShelf?: number; forShop?: number; locate?: Locate | null; withMail?: boolean; shelves?: boolean; mail?: Mail; kind?: 'fake' | 'openrouter';
} = {}) {
  const log: string[] = [];
  const clock = { now };
  const asked: string[] = [];
  const inner = reader ?? fakeReader(() => clock.now);
  const folder = newFolder();
  const path = join(folder, 'prices.db');
  const book = new Book(path);
  const say = (line: string) => void log.push(line);
  const file = { now: () => readPrices(text, dayOf(clock.now)) };
  const places = new Places(book, locate, say);
  const people = new Accounts(join(folder, 'accounts.db'));
  const mails: { to: string; code: string }[] = [];
  const names = namesApp({ file, book, now: () => clock.now });
  const app = serverApp({
    settings: { codes: ['mei-1', 'ben-2'], perCode, perDay, shelves, app: 'https://jxboi.github.io', reader: kind, nearKm: 2 },
    file, book, places, second, now: () => clock.now, say, patience, forShelf, forShop,
    accounts: withMail ? { book: people, mail: mail ?? (async (to, code) => void mails.push({ to, code })) } : null,
    reader: ask => {
      asked.push(ask.fake ?? '');
      return inner(ask);
    },
  });
  const send = (fake = '', { code = 'mei-1', body = JPEG as string | Uint8Array<ArrayBuffer>, headers = {}, signal }: { code?: string; body?: string | Uint8Array<ArrayBuffer>; headers?: Record<string, string>; signal?: AbortSignal } = {}) =>
    Promise.resolve(app.request(`/receipts${fake && `?fake=${fake}`}`, { method: 'POST', body, signal, headers: { ...(code && { Authorization: `Bearer ${code}` }), ...headers } }));
  const shelf = (shop: string | null, fake = 'shelf', { code = 'mei-1' } = {}) =>
    Promise.resolve(app.request(`/shelves?fake=${fake}`, { method: 'POST', body: JPEG, headers: { Authorization: `Bearer ${code}`, ...(shop !== null && { 'X-Shop': encodeURIComponent(shop) }) } }));
  /** The shop of a shelf that was read before. */
  const shopOf = (waiting: string, shop: string, { code = 'mei-1', signal }: { code?: string; signal?: AbortSignal } = {}) =>
    Promise.resolve(app.request(`/shelves/${waiting}`, { method: 'POST', signal, headers: { Authorization: `Bearer ${code}`, 'X-Shop': encodeURIComponent(shop) } }));
  return { app, shelf, shopOf, names, book, file, folder, log, clock, asked, send, path, mails, people };
}
export const answerOf = async (response: Response) => (await response.json()) as Answer;
