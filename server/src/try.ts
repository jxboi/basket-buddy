import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, extname, join } from 'node:path';
import { BIGGEST, kindOf } from './app';
import { dayOf } from './days';
import { agree, agreeAtOnce, type Named } from './naming';
import { partsFor } from './parts';
import { byOtherName } from './product';
import { check, type ReadItem } from './receipt';
import { settingsFrom } from './settings';
import { bothSay, checkShelf, noSize, whereFrom } from './shelf';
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

async function main() {
  const shelf = process.argv[2] === '--shelf';
  const [typed, path] = shelf ? process.argv.slice(3) : [undefined, process.argv[2]];
  const folder = path?.replace(/^~(?=$|\/)/, homedir());
  if (!folder) throw new Error(shelf ? 'Say which shop and which folder: bun run try --shelf "Popular at Bedok Mall" ~/shelves' : 'Say which folder: bun run try ~/receipts');
  const settings = settingsFrom(process.env);
  const { reader, second, file } = partsFor(settings, text => console.log(text));
  const list = file.now();
  const where = shelf ? whereFrom(encodeURIComponent(typed!), list) : null;
  if (shelf && !where) throw new Error('There is no shop in the first words after --shelf');
  const names = readdirSync(folder).filter(name => PHOTOS.includes(extname(name).toLowerCase())).sort();
  if (!names.length) throw new Error(`There are no photos in ${folder}`);
  console.log(`Reading ${names.length} photos with ${settings.reader === 'fake' ? 'the fake reader' : settings.model}${second ? `, and names with ${settings.reader === 'fake' ? 'its stand-in' : settings.namesModel}` : ''}${where ? `. The shop is ${lineOf(where)}` : ''}\n`);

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
      // A shelf is looked at twice, as in the app
      const looks = await Promise.all((where ? [false, true] : [false]).map(again => reader({ photo: { bytes, type }, list, signal: AbortSignal.timeout(30_000), ...(where && { shelf: today, again }) })));
      const read = (performance.now() - started) / 1000;
      const { answer } = looks[0]!;
      cost = looks.reduce((sum, { dollars }) => sum + dollars, 0);
      if (where) {
        const checked = looks.map(look => checkShelf(look.answer, list, today));
        const { labels, problem } = bothSay(checked[0]!, checked[1]!);
        // How many it saw, also those that are not clear
        const each = looks.flatMap(({ answer }, i) => {
          const { kind, one_product: one, labels: all } = answer as { kind?: unknown; one_product?: unknown; labels?: { name_from?: unknown; size?: unknown; size_from?: unknown }[] };
          const { labels, seen, unclear } = checked[i]!;
          return [
            `  Look ${i + 1}: "${kind}", with ${all?.length ?? 0} labels of ${seen} seen, ${labels.length} of them clear${one ? ', one sign with its product' : ''}${all?.some(l => l.name_from === 'pack') ? ', the name is from the pack' : ''}`,
            ...labels.map(({ line, price, until }) => `    clear      ${money(price)}  ${line}${until ? ` (until ${until})` : ''}`),
            ...unclear.map(line => `    not clear  ${line}`),
            ...(all?.some(l => l.size) ? [`    sizes: ${all.map(l => (l.size ? `${l.size} (${l.size_from})` : 'none')).join(', ')}`] : []),
          ];
        });
        const asked = second ? labels.filter(({ line }) => !byOtherName(line, list)) : [];
        const both = asked.length ? await agreeAtOnce({ shop: where.shop, lines: asked, second: second!, list, fake: 'shelf', signal: AbortSignal.timeout(30_000) }) : null;
        forNames = both?.dollars ?? 0;
        lines = [
          `  ${read.toFixed(1)} s for both looks, ${((performance.now() - started) / 1000 - read).toFixed(1)} s for the names`,
          ...each,
          `  The same in both looks: ${labels.length}`,
          ...(problem ? [`  The app would say: ${problem}`] : noSize(labels) ? ['  The app would say: no-size, unless it knows the product already'] : []),
          ...labels.flatMap(label => {
            const { line, guess, sizeless, price, until } = label;
            const known = byOtherName(line, list);
            const one = both?.named[asked.indexOf(label)];
            return [
              `  ${money(price).padStart(8)}  ${line}  →  ${guess || 'no idea'}${sizeless ? ' (no pack size)' : ''}${until ? ` (offer until ${until})` : ''}`,
              ...(known ? [`            known from your price file: ${known.name}`] : one ? [opinion(one)] : []),
            ];
          }),
          ...(both?.trouble ? [`  The second AI failed: ${(both.trouble as Error).message}`] : []),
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
