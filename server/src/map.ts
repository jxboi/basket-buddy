import type { Settings } from './settings';

/** A place on the earth, in degrees. */
export interface Point {
  lat: number;
  lon: number;
}

/** Turns the postal code of a shop into a point, or null when the map service does not know it. It gets nothing else. */
export type Locate = (postal: string, signal: AbortSignal) => Promise<Point | null>;

/** How long a degree is in Singapore, in metres. The earth is not quite round, so the two differ. */
const NORTH = 110_574;
const EAST = 111_290;

/** In a straight line, in metres. */
export const metres = (a: Point, b: Point) => Math.hypot((a.lat - b.lat) * NORTH, (a.lon - b.lon) * EAST);

/** In steps of 100 metres, as it is shown. Two shops in one building are not 0 m apart. */
export const inSteps = (metres: number) => Math.max(100, Math.round(metres / 100) * 100);

const ONEMAP = 'https://www.onemap.gov.sg';
/** Too many tries can get an account banned. */
const AFTER_REFUSAL = 3_600_000;

/** OneMap, from the Singapore Land Authority. Since December 2026 it answers only with a free account. */
export function oneMap({ email, password }: NonNullable<Settings['map']>, url = ONEMAP, now = Date.now): Locate {
  let token = { text: '', until: 0 };
  let refused = -Infinity;
  // Several shops can be looked up at once, and one sign-in is enough
  let signingIn: Promise<void> | undefined;
  const logIn = async (signal: AbortSignal) => {
    if (now() - refused < AFTER_REFUSAL) throw new Error('not signed in');
    refused = now();
    const response = await fetch(`${url}/api/auth/post/getToken`, { method: 'POST', signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
    const said = response.ok ? ((await response.json()) as any) : null;
    if (typeof said?.access_token !== 'string') throw new Error('not signed in');
    refused = -Infinity;
    // It holds for three days
    token = { text: said.access_token, until: now() + 2 * 86_400_000 };
  };
  return async (postal, signal) => {
    if (token.until < now()) await (signingIn ??= logIn(signal).finally(() => (signingIn = undefined)));
    const response = await fetch(`${url}/api/common/elastic/search?searchVal=${postal}&returnGeom=Y&getAddrDetails=Y&pageNum=1`, { signal, headers: { Authorization: token.text } });
    if (!response.ok) {
      token.until = 0;
      throw new Error('no answer');
    }
    const { results } = (await response.json()) as any;
    const found = Array.isArray(results) ? results.find(r => r?.POSTAL === postal) : undefined;
    const point = { lat: Number(found?.LATITUDE), lon: Number(found?.LONGITUDE) };
    return found && point.lat && point.lon ? point : null;
  };
}

/** What is known about places. The book keeps it. */
interface Kept {
  /** Postal codes without a point that were not asked for today. */
  unplaced(today: string): string[];
  setTried(postal: string, today: string): void;
  setPoint(postal: string, point: Point): void;
}

/** The longest a result waits for the map, and how long the map may take after that. */
const AT_MOST = 1000;
const PATIENCE = 10_000;

/** Looks up each shop once, and one that was not found again the next day. */
export class Places {
  private asked = new Map<string, Promise<void>>();

  constructor(private kept: Kept, private locate: Locate | null, private say: (text: string) => void) {}

  /** Comes back when the points of these postal codes are there, or after a second for all of them together. The rest goes on by itself. */
  async find(postals: string[], today: string): Promise<void> {
    if (!this.locate) return;
    const missing = this.kept.unplaced(today);
    const mine = Promise.all(postals.map(postal => (missing.includes(postal) ? this.ask(postal, today) : this.asked.get(postal))));
    void (async () => {
      await mine;
      // Another receipt can have asked for one meanwhile
      for (const other of missing) if (this.kept.unplaced(today).includes(other)) await this.ask(other, today);
    })();
    let timer: Timer | undefined;
    await Promise.race([mine, new Promise(resolve => (timer = setTimeout(resolve, AT_MOST)))]);
    clearTimeout(timer);
  }

  private ask(postal: string, today: string): Promise<void> {
    const before = this.asked.get(postal);
    if (before) return before;
    this.kept.setTried(postal, today);
    const asking = this.locate!(postal, AbortSignal.timeout(PATIENCE))
      .then(point => {
        if (point) this.kept.setPoint(postal, point);
        else this.say('The map service does not know a postal code');
      })
      .catch(() => this.say('The map service did not answer. It is asked again tomorrow'))
      .finally(() => this.asked.delete(postal));
    this.asked.set(postal, asking);
    return asking;
  }
}
