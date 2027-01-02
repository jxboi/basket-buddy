import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, extname, join } from 'node:path';
import { BIGGEST, kindOf } from './app';
import { dayOf } from './days';
import { agree, type Named } from './naming';
import { partsFor } from './parts';
import { byOtherName } from './product';
import { check, type ReadItem } from './receipt';
import { settingsFrom } from './settings';
import { checkShelf, nameOf, noSize, whereFrom } from './shelf';
import { lineOf } from '../../src/shopLine';

// Reads every photo in a folder and prints what was found. It keeps nothing, not even a price.
// For photos of shelves: bun run try --shelf "Popular at Bedok Mall" ~/shelves. That also works while SHELVES is off.

const money = (cents: number) => (cents / 100).toFixed(2);
const PHOTOS = ['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif'];

/** As small as the app sends it, which a Mac can do by itself. Elsewhere the photo is sent as it is. */
function load(path: string): Uint8Array {
  if (process.platform === 'darwin') {
    const folder = mkdtempSync(join(tmpdir(), 'basket-buddy-'));
    const small = join(folder, 'photo.jpg');
    try {
      const { success } = Bun.spawnSync(['sips', '-Z', '2000', '-s', 'format', 'jpeg', '-s', 'formatOptions', '85', path, '--out', small]);
      if (success) return new Uint8Array(readFileSync(small));
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  }
  return new Uint8Array(readFileSync(path));
}

/** What the second AI said, and what comes of it. */
function opinion({ second, product, why }: Named) {
  const said = second || (second === undefined ? 'no answer' : 'no idea');
  const result = product ? `agreed: ${product}` : `${product === null ? 'left out' : 'asked again next time'}, ${why}`;
  return `            second AI: ${said}  →  ${result}`;
}

/** Everything about the price of a label as the AI gave it, to see why one does not count. */
const raw = (all: Record<string, unknown>[]) =>
  all.map(one => `    said       ${['line', 'size', 'size_from', 'price', 'offer', 'offer_until', 'several', 'several_price', 'saving', 'clear', 'missing', 'by_weight', 'name', 'product', 'sure'].filter(key => key in one).map(key => `${key}=${JSON.stringify(one[key])}`).join(' ')}`);

async function main() {
  const shelf = process.argv[2] === '--shelf';
  const [typed, path] = shelf ? process.argv.slice(3) : [undefined, process.argv[2]];
  const folder = path?.replace(/^~(?=$|\/)/, homedir());
  if (!folder) throw new Error(shelf ? 'Say which shop and which folder: bun run try --shelf "Popular at Bedok Mall" ~/shelves' : 'Say which folder: bun run try ~/receipts');
  const settings = settingsFrom(process.env);
  const { reader, file, ...parts } = partsFor(settings, text => console.log(text));
  // Shelves are named by the one model that reads them
  const second = shelf ? null : parts.second;
  const list = file.now();
  const where = shelf ? whereFrom(encodeURIComponent(typed!), list) : null;
  if (shelf && !where) throw new Error('There is no shop in the first words after --shelf');
  const names = readdirSync(folder).filter(name => PHOTOS.includes(extname(name).toLowerCase())).sort();
  if (!names.length) throw new Error(`There are no photos in ${folder}`);
  console.log(`Reading ${names.length} photos with ${settings.reader === 'fake' ? 'the fake reader' : shelf ? settings.shelfModel : settings.model}${second ? `, and names with ${settings.reader === 'fake' ? 'its stand-in' : settings.namesModel}` : ''}${where ? `. The shop is ${lineOf(where)}` : ''}\n`);

  let seconds = 0;
  let dollars = 0;
  let failed = 0;
  for (const name of names) {
    const started = performance.now();
    let cost = 0;
    let forNames = 0;
    let lines: string[];
    try {
      const bytes = load(join(folder, name));
      const type = kindOf(bytes);
      if (!type) throw new Error('not a JPEG, PNG or WebP');
      if (bytes.length > BIGGEST) throw new Error('more than 8 MB');
      const today = dayOf(new Date());
      const { answer, dollars: paid } = await reader({ photo: { bytes, type }, list, signal: AbortSignal.timeout(where ? 48_000 : 30_000), ...(where && { shelf: today }) });
      cost = paid;
      if (where) {
        const { labels, seen, unclear, problem } = checkShelf(answer, list, today);
        const { kind, one_product: one, labels: all } = answer as { kind?: unknown; one_product?: unknown; labels?: Record<string, unknown>[] };
        lines = [
          `  "${kind}", with ${all?.length ?? 0} labels of ${seen} seen, ${labels.length} of them clear${one ? ', one sign with its product' : ''}`,
          ...unclear.map(line => `    not clear  ${line}`),
          ...raw(all ?? []),
          ...(problem ? [`  The app would say: ${problem}`] : noSize(labels) ? ['  The app would say: no-size, unless it knows the product already'] : []),
          ...labels.flatMap(({ line, guess, price, until }) => {
            const known = byOtherName(line, list);
            const { product, why } = nameOf({ line, guess }, list);
            return [
              `  ${money(price).padStart(8)}  ${line}  →  ${guess || 'no idea'}${until ? ` (offer until ${until})` : ''}`,
              `            ${known ? `known from your price file: ${known.name}` : product ? `counts as ${product}` : `left out, ${why}`}`,
            ];
          }),
        ];
      } else {
        const read = check(answer, list, today);
        if (typeof read === 'string') lines = [`  ${read}`];
        else {
          // Nothing by weight, nothing from a shop without groceries, and nothing that the price file knows. The name table is not looked at.
          const asked = second && read.groceries && read.foreign === undefined ? read.items.filter(item => !item.byWeight && !byOtherName(item.line, list)) : [];
          const both = asked.length ? await agree({ shop: read.shop ?? '', lines: asked, second: second!, list, signal: AbortSignal.timeout(30_000) }) : null;
          forNames = both?.dollars ?? 0;
          const named = (item: ReadItem) => {
            const known = !item.byWeight && read.foreign === undefined && byOtherName(item.line, list);
            if (known) return [`            known from your price file: ${known.name}`];
            const one = both?.named[asked.indexOf(item)];
            return one ? [opinion(one)] : [];
          };
          const sum = read.items.reduce((sum, item) => sum + item.paid, 0);
          lines = [
            `  ${read.shop ?? 'no shop'}${read.postal ? ` (${read.postal})` : ''}, ${read.day ?? 'no day'}, ${read.cut ? 'cut off, at least' : 'total'} ${money(read.total)}`,
            ...read.items.flatMap(item => {
              const { line, guess, quantity, price, paid, deal, byWeight } = item;
              const first = `  ${money(paid).padStart(8)}  ${line}${quantity > 1 ? `, ${quantity} at ${money(price)}` : ''}  →  ${guess || 'no idea'}${deal ? ' (deal)' : ''}${byWeight ? ' (by weight)' : ''}`;
              return [first, ...named(item)];
            }),
            ...(both?.trouble ? [`  The second AI failed: ${(both.trouble as Error).message}`] : []),
            ...(Math.abs(sum - read.total) > 5 ? [`  The items add up to ${money(sum)}, not to the total. Its prices would only be kept for history`] : []),
            ...(read.foreign === undefined ? [] : ['  Not from Singapore, so nothing would be kept']),
          ];
        }
      }
    } catch (error) {
      failed++;
      lines = [`  Failed: ${(error as Error).message}`];
    }
    const took = (performance.now() - started) / 1000;
    seconds += took;
    dollars += cost + forNames;
    console.log(`${basename(name)}  ${took.toFixed(1)} s, $${cost.toFixed(4)}${second ? ` and $${forNames.toFixed(4)} for the names` : ''}\n${lines.join('\n')}\n`);
  }
  console.log(`${names.length} photos, ${failed} failed, ${seconds.toFixed(1)} s, $${dollars.toFixed(4)}`);
}

main().catch(error => {
  console.error((error as Error).message);
  process.exit(1);
});
