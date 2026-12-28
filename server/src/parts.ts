import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { dayOf } from './days';
import { fakeMap, fakePrices, fakeReader } from './fake';
import { oneMap, type Locate } from './map';
import { openRouter } from './openrouter';
import { PriceFile, readPrices } from './priceFile';
import type { Reader } from './receipt';
import { HOME, type Settings } from './settings';

const EXAMPLE = join(HOME, 'prices.example.csv');

/** The reader, the prices and the map service that the settings ask for. */
export function partsFor(settings: Settings, say: (text: string) => void, now = () => new Date()): { reader: Reader; file: PriceFile; locate: Locate | null } {
  const today = () => dayOf(now());
  if (settings.reader === 'fake') {
    const own = join(settings.data, 'prices.csv');
    // Sample prices, unless somebody put a file there to try something
    const file = existsSync(own)
      ? new PriceFile(own, text => readPrices(text, today()), say)
      : new PriceFile(EXAMPLE, text => readPrices(fakePrices(text, today()), today()), say);
    return { reader: fakeReader(now), file, locate: fakeMap };
  }
  const file = new PriceFile(join(settings.data, 'prices.csv'), text => readPrices(text, today()), say);
  return { reader: openRouter(settings), file, locate: settings.map && oneMap(settings.map) };
}
