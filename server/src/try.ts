import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, extname, join } from 'node:path';
import { BIGGEST, kindOf } from './app';
import { dayOf } from './days';
import { agree } from './naming';
import { partsFor } from './parts';
import { byOtherName } from './product';
import { check, type ReadItem } from './receipt';
import { settingsFrom } from './settings';

// Reads every photo in a folder and prints what was found. It keeps nothing, not even a price.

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

async function main() {
  const folder = process.argv[2]?.replace(/^~(?=$|\/)/, homedir());
  if (!folder) throw new Error('Say which folder: bun run try ~/receipts');
  const settings = settingsFrom(process.env);
  const { reader, second, file } = partsFor(settings, text => console.log(text));
  const list = file.now();
  const names = readdirSync(folder).filter(name => PHOTOS.includes(extname(name).toLowerCase())).sort();
  if (!names.length) throw new Error(`There are no photos in ${folder}`);
  console.log(`Reading ${names.length} photos with ${settings.reader === 'fake' ? 'the fake reader' : settings.model}${second ? `, and names with ${settings.reader === 'fake' ? 'its stand-in' : settings.namesModel}` : ''}\n`);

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
      const { answer, dollars } = await reader({ photo: { bytes, type }, list, signal: AbortSignal.timeout(30_000) });
      cost = dollars;
      const read = check(answer, list, dayOf(new Date()));
      if (typeof read === 'string') lines = [`  ${read}`];
      else {
        // Nothing by weight, nothing from a shop without groceries, and nothing that the price file knows. The name table is not looked at.
        const asked = second && read.groceries && read.foreign === undefined ? read.items.filter(item => !item.byWeight && !byOtherName(item.line, list)) : [];
        const both = asked.length ? await agree({ shop: read.shop ?? '', lines: asked, second: second!, list, signal: AbortSignal.timeout(30_000) }) : null;
        forNames = both?.dollars ?? 0;
        /** What the second AI said, and what comes of it. */
        const named = (item: ReadItem) => {
          const known = !item.byWeight && read.foreign === undefined && byOtherName(item.line, list);
          if (known) return [`            known from your price file: ${known.name}`];
          const one = both?.named[asked.indexOf(item)];
          if (!one) return [];
          const said = one.second || (one.second === undefined ? 'no answer' : 'no idea');
          const result = one.product ? `agreed: ${one.product}` : `${one.product === null ? 'left out' : 'asked again next time'}, ${one.why}`;
          return [`            second AI: ${said}  →  ${result}`];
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
