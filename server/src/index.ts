import { join } from 'node:path';
import { BIGGEST, serverApp } from './app';
import { Book } from './book';
import { dayOf } from './days';
import { addOldPrice } from './fake';
import { partsFor } from './parts';
import { settingsFrom, type Settings } from './settings';

const say = (text: string) => console.log(`${new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Singapore' })}  ${text}`);

let settings: Settings;
try {
  settings = settingsFrom(process.env);
} catch (error) {
  console.error((error as Error).message);
  process.exit(1);
}

const { reader, file } = partsFor(settings, say);
const book = new Book(join(settings.data, 'prices.db'));
if (settings.reader === 'fake') addOldPrice(book, dayOf(new Date()));
file.now();
if (!settings.codes.length) say('There are no CODES in .env, so nobody can send a photo yet');

const server = Bun.serve({
  // Only this computer. Tailscale Funnel passes on what comes from outside.
  hostname: '127.0.0.1',
  port: settings.port,
  // Longer than reading a photo may take
  idleTimeout: 60,
  // A little more than a photo may be, so that one just over it still gets an answer
  maxRequestBodySize: BIGGEST + 1024 * 1024,
  fetch: serverApp({ settings, file, book, reader, say }).fetch,
});
say(`Listening on http://localhost:${server.port} with the ${settings.reader === 'fake' ? 'fake reader' : settings.model}`);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.stop(true);
    book.close();
    process.exit(0);
  });
}
