import { expect, test } from 'bun:test';
import { inSteps, metres, oneMap, type Locate } from '../src/map';
import { answerOf, cleanUp, NOON, start } from './start';

cleanUp();

test('the distance is right within 50 m, checked against the usual formula for the shape of the earth (Vincenty)', () => {
  // Orchard to Bishan, Jurong East to Tampines, Woodlands to HarbourFront
  const known = [[[1.304, 103.8318], [1.3508, 103.8488], 5510], [[1.3331, 103.7423], [1.3526, 103.9447], 22628], [[1.4361, 103.786], [1.2644, 103.8222], 19408]] as const;
  for (const [[lat, lon], [lat2, lon2], right] of known) expect(Math.abs(metres({ lat, lon }, { lat: lat2, lon: lon2 }) - right)).toBeLessThan(50);
  expect([0, 40, 640, 660, 1949, 2049, 2051].map(inSteps)).toEqual([100, 100, 600, 700, 1900, 2000, 2100]);
});

/** A map service that remembers what it was asked. */
const watched = (answer: Locate) => {
  const asked: string[] = [];
  const locate: Locate = (postal, signal) => {
    asked.push(postal);
    return answer(postal, signal);
  };
  return { asked, locate };
};

test('each shop is looked up once, and one that was not found again the next day', async () => {
  let works = false;
  const { asked, locate } = watched(async () => {
    if (!works) throw new Error('SECRET down');
    return { lat: 1.35, lon: 103.85 };
  });
  const { send, clock, log } = start({ locate });
  await send('mixed');
  await send('mixed');
  expect(asked).toEqual(['570101']);
  works = true;
  clock.now = new Date(NOON.getTime() + 86_400_000);
  await send('mixed');
  // Another receipt also brings back a shop that is still missing
  clock.now = new Date(NOON.getTime() + 2 * 86_400_000);
  await Promise.all([send('mixed'), send('no-prices'), send('new-names')]);
  expect(asked).toEqual(['570101', '570101']);
  expect(log.join()).not.toMatch(/SECRET|570101/);
});

test('a slow map service holds a result back for a second at most, and its answer counts later', async () => {
  let done = () => {};
  const { asked, locate } = watched(() => new Promise(resolve => (done = () => resolve({ lat: 1.35, lon: 103.85 }))));
  const { send, book } = start({ locate });
  const started = performance.now();
  expect((await answerOf(await send('mixed'))).items).toHaveLength(6);
  expect(performance.now() - started).toBeLessThan(1300);
  done();
  await Bun.sleep(10);
  expect(book.unplaced('2027-01-01')).toEqual([]);
  expect(asked).toHaveLength(1);
});

test('several shops that are slow hold a result back for one second together', async () => {
  const { asked, locate } = watched(() => new Promise(() => {}));
  const { send, book, file } = start({ locate });
  const rice = file.now().products.find(p => p.name === 'SongHe Thai Rice 5kg')!.name;
  for (const [i, postal] of ['570102', '560103', '640104'].entries()) {
    book.put(rice, { shop: 'Sheng Siong', postal, price: 1000 + i, day: '2026-12-28' });
    book.addBranch('Sheng Siong', postal);
  }
  const started = performance.now();
  await send('mixed');
  expect(performance.now() - started).toBeLessThan(1300);
  expect(asked.sort()).toEqual(['560103', '570101', '570102', '640104']);
});

test('without a map service nobody waits, and nothing is marked as tried', async () => {
  const { send, book } = start({ locate: null });
  await send('mixed');
  expect(book.unplaced('2026-12-28')).toEqual(['570101']);
});

test('OneMap gets the account once and then only postal codes, and a refusal is not repeated', async () => {
  const got: string[] = [];
  let open = true;
  const stand = Bun.serve({
    port: 0,
    async fetch(request) {
      const { pathname, search } = new URL(request.url);
      got.push(`${request.method} ${pathname}${search} ${request.headers.get('Authorization')} ${await request.text()}`);
      if (pathname.endsWith('getToken')) return open ? Response.json({ access_token: 'T', expiry_timestamp: '1' }) : new Response('', { status: 401 });
      return Response.json({ found: 2, results: [{ POSTAL: 'NIL', LATITUDE: '1', LONGITUDE: '2' }, ...(search.includes('570101') ? [{ POSTAL: '570101', LATITUDE: '1.35', LONGITUDE: '103.85' }] : [])] });
    },
  });
  const url = `http://localhost:${stand.port}`;
  const signal = AbortSignal.timeout(5000);
  const locate = oneMap({ email: 'a@b.c', password: 'p' }, url);
  expect(await locate('570101', signal)).toEqual({ lat: 1.35, lon: 103.85 });
  expect(await locate('999999', signal)).toBeNull();
  const search = (postal: string) => `GET /api/common/elastic/search?searchVal=${postal}&returnGeom=Y&getAddrDetails=Y&pageNum=1 T `;
  expect(got).toEqual(['POST /api/auth/post/getToken null {"email":"a@b.c","password":"p"}', search('570101'), search('999999')]);
  // Two at once, and still one sign-in
  const fresh = oneMap({ email: 'a@b.c', password: 'p' }, url);
  await Promise.all([fresh('570101', signal), fresh('999999', signal)]);
  expect(got.splice(3).filter(line => line.includes('getToken'))).toHaveLength(1);
  open = false;
  const refused = oneMap({ email: 'a@b.c', password: 'no' }, url);
  for (let i = 0; i < 3; i++) await expect(refused('570101', signal)).rejects.toThrow('not signed in');
  expect(got).toHaveLength(4);
  await stand.stop(true);
});
