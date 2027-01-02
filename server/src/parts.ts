import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { dayOf } from './days';
import { fakeMap, fakePrices, fakeReader, fakeSecond } from './fake';
import { oneMap, type Locate } from './map';
import { openRouter } from './openrouter';
import { PriceFile, readPrices } from './priceFile';
import type { Reader } from './receipt';
import { noSecond, secondFrom, type Second } from './second';
import { HOME, type Settings } from './settings';

const EXAMPLE = join(HOME, 'prices.example.csv');

/** The reader, the second AI, the prices and the map service that the settings ask for. */
export function partsFor(settings: Settings, say: (text: string) => void, now = () => new Date()): { reader: Reader; second: Second | null; file: PriceFile; locate: Locate | null } {
  const today = () => dayOf(now());
  const why = noSecond(settings);
  if (why) say(why);
  if (settings.reader === 'fake') {
    const own = join(settings.data, 'prices.csv');
    // Sample prices, unless somebody put a file there to try something
    const file = existsSync(own)
      ? new PriceFile(own, text => readPrices(text, today()), say)
      : new PriceFile(EXAMPLE, text => readPrices(fakePrices(text, today()), today()), say);
    return { reader: fakeReader(now), second: why ? null : fakeSecond, file, locate: fakeMap };
  }
  const file = new PriceFile(join(settings.data, 'prices.csv'), text => readPrices(text, today()), say);
  // Somebody stands in the shop while a shelf is read, so the model may not think for long
  const [receipts, shelves] = [openRouter(settings), openRouter({ ...settings, model: settings.shelfModel, effort: 'low', most: 8_000 })];
  return { reader: ask => (ask.shelf ? shelves : receipts)(ask), second: why ? null : secondFrom({ ...settings, model: settings.namesModel }), file, locate: settings.map && oneMap(settings.map) };
}
