import { Database } from 'bun:sqlite';
import { describe, expect, test } from 'bun:test';
import { cleanUp, start } from './start';

cleanUp();

// The photo of a shelf comes first, and its shop later. What counts is the same as in shelf.test.ts.

const rows = (path: string) => {
  const file = new Database(path, { readonly: true });
  const found = file.query('SELECT DISTINCT shop, place FROM shelf').all();
  file.close();
  return found;
};
const read = async (it: ReturnType<typeof start>, fake = 'shelf-none') => (await (await it.shelf(null, fake)).json()) as { waiting: string; problem?: string };

describe('a shelf whose shop comes later', () => {
  test('saves nothing before the shop, and then the same as with both together', async () => {
    const [it, before] = [start({ shelves: true }), start({ shelves: true })];
    const { waiting, ...more } = await read(it);
    expect(waiting).toMatch(/^[\w-]{36}$/);
    expect(more).toEqual({});
    expect(rows(it.path)).toEqual([]);
    const answer = await (await it.shopOf(waiting, 'Giant at Suntec City')).json();
    expect(answer).toMatchObject({ shop: 'Giant', place: 'Suntec City', added: 5 });
    expect(answer).toEqual(await (await before.shelf('Giant at Suntec City', 'shelf-none')).json());
    expect(rows(it.path)).toEqual([{ shop: 'Giant', place: 'Suntec City' }]);
    // Only once
    expect((await it.shopOf(waiting, 'Popular')).status).toBe(404);
    expect(it.log.join('\n')).not.toMatch(/Giant|Suntec|mei-1/);
  });
  test('says at once when the photo brings nothing', async () => {
    expect(await read(start({ shelves: true }), 'shelf-crowd')).toEqual({ problem: 'too-many-labels' } as never);
  });
  test('is one photo of the day, and only for the code that sent it', async () => {
    const it = start({ shelves: true, perCode: 1 });
    const { waiting } = await read(it);
    expect((await it.shopOf(waiting, 'Giant', { code: 'ben-2' })).status).toBe(404);
    expect((await it.shopOf(waiting, 'Giant', { code: 'nobody' })).status).toBe(401);
    expect((await it.shopOf(waiting, '?!')).status).toBe(400);
    expect((await it.shopOf(waiting, 'Giant')).status).toBe(200);
    expect((await it.shelf(null)).status).toBe(429);
  });
  test('is forgotten when nobody says the shop', async () => {
    const it = start({ shelves: true, forShop: 30 });
    const { waiting } = await read(it);
    await Bun.sleep(60);
    expect((await it.shopOf(waiting, 'Giant')).status).toBe(404);
    expect(rows(it.path)).toEqual([]);
  });
  test('does not exist while shelves are off', async () => {
    expect((await start().shopOf('x', 'Giant')).status).toBe(404);
  });
});
