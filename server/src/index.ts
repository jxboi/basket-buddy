import { join } from 'node:path';
import { BIGGEST, serverApp } from './app';
import { Book } from './book';
import { dayOf } from './days';
import { addOldPrice } from './fake';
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

const { reader, file } = partsFor(settings, say);
const book = need(() => new Book(join(settings.data, 'prices.db')), error => `The prices cannot be kept in ${settings.data}, which is DATA in .env: ${error.message}`);
if (settings.reader === 'fake') addOldPrice(book, dayOf(new Date()));
file.now();
// So that a wrong line is named soon after the file is saved, not at the next photo
setInterval(() => file.now(), 2000);
if (!settings.codes.length) say('There are no CODES in .env, so nobody can send a photo yet');

const server = need(() => Bun.serve({
  // Only this computer. Tailscale Funnel passes on what comes from outside.
  hostname: '127.0.0.1',
  port: settings.port,
  // Longer than reading a photo may take
  idleTimeout: 60,
  // A little more than a photo may be, so that one just over it still gets an answer
  maxRequestBodySize: BIGGEST + 1024 * 1024,
  fetch: serverApp({ settings, file, book, reader, say }).fetch,
}), error => ((error as NodeJS.ErrnoException).code === 'EADDRINUSE'
  ? `Port ${settings.port} is in use, maybe by this server already. Stop the other one, or change PORT in .env`
  : `The server cannot listen on port ${settings.port}, which is PORT in .env: ${error.message}`));
say(`Listening on http://localhost:${server.port} with the ${settings.reader === 'fake' ? 'fake reader' : settings.model}`);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.stop(true);
    book.close();
    process.exit(0);
  });
}
