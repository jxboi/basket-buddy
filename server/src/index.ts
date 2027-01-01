import { join } from 'node:path';
import { Accounts } from './accounts';
import { BIGGEST, serverApp } from './app';
import { Book } from './book';
import { dayOf } from './days';
import { addSeen } from './fake';
import { Places } from './map';
import { FAKE_CODE, fakeMail, mailFrom } from './mail';
import { namesApp } from './namesPage';
import { partsFor } from './parts';
import { settingsFrom, type Settings } from './settings';

const say = (text: string) => console.log(`${new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Singapore' })}  ${text}`);

/** Without these the server cannot start, so it says in plain words why. */
function need<T>(get: () => T, words = (error: Error) => error.message): T {
  try {
    return get();
  } catch (error) {
    console.error(words(error as Error));
    process.exit(1);
  }
}

const settings: Settings = need(() => settingsFrom(process.env));

const { reader, second, file, locate } = partsFor(settings, say);
const book = need(() => new Book(join(settings.data, 'prices.db')), error => `The prices cannot be kept in ${settings.data}, which is DATA in .env: ${error.message}`);
const fake = settings.reader === 'fake';
const mail = fake ? fakeMail : settings.mail && mailFrom(settings.mail);
const accounts = need(() => new Accounts(join(settings.data, fake ? 'accounts-fake.db' : 'accounts.db'), fake ? { pick: () => FAKE_CODE, most: { address: Infinity, invite: Infinity, day: Infinity } } : {}), error => `The accounts cannot be kept in ${settings.data}, which is DATA in .env: ${error.message}`);
if (fake) addSeen(book, dayOf(new Date()));
file.now();
// So that a wrong line is named soon after the file is saved, not at the next photo
setInterval(() => file.now(), 2000);
if (!settings.codes.length) say('There are no CODES in .env, so nobody can send a photo yet');
if (!mail) say('There is no MAIL_USER in .env, so nobody can sign up or sign in');
if (!locate) say('There is no ONEMAP_EMAIL in .env, so tips do not say how far a shop is');

const server = need(() => Bun.serve({
  // Only this computer. Tailscale Funnel passes on what comes from outside.
  hostname: '127.0.0.1',
  port: settings.port,
  // Longer than reading a photo may take
  idleTimeout: 60,
  // A little more than a photo may be, so that one just over it still gets an answer
  maxRequestBodySize: BIGGEST + 1024 * 1024,
  fetch: serverApp({ settings, file, book, places: new Places(book, locate, say), reader, second, accounts: mail && { book: accounts, mail }, say }).fetch,
}), error => ((error as NodeJS.ErrnoException).code === 'EADDRINUSE'
  ? `Port ${settings.port} is in use, maybe by this server already. Stop the other one, or change PORT in .env`
  : `The server cannot listen on port ${settings.port}, which is PORT in .env: ${error.message}`));
say(`Listening on http://localhost:${server.port} with the ${settings.reader === 'fake' ? 'fake reader' : settings.model}`);

// The owner's page has a port of its own. When it cannot have it, the testers do not notice.
let names: ReturnType<typeof Bun.serve> | undefined;
try {
  names = Bun.serve({ hostname: '127.0.0.1', port: settings.namesPort, maxRequestBodySize: 10_000, fetch: namesApp({ file, book }).fetch });
  say(`The names to check are on http://localhost:${names.port}`);
} catch {
  say(`Port ${settings.namesPort} is in use, so there is no page for the names. Change NAMES_PORT in .env`);
}

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.stop(true);
    names?.stop(true);
    book.close();
    accounts.close();
    process.exit(0);
  });
}
