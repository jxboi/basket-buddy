import { asPrinted } from './suggest';
import { FAKE_IDS, SHELF_FAKE_IDS, type Fake, type ShelfFake } from './fakes';

// An invite link, `?try=CODE`, turns on real receipts. Without a code the app never sends anything.

const KEY = 'basket-buddy/try';

/** Where the server is. Empty in a build without one, and then everybody gets the samples. */
const SERVER = ((): string => {
  const address = (import.meta.env?.VITE_API_URL ?? '').trim().replace(/\/+$/, '');
  return address && !/^https?:\/\//.test(address) ? `https://${address}` : address;
})();

let arrived = false;

/** The code from the link, which then disappears from the address, or else the one from before. */
function readCode(): string {
  if (typeof location === 'undefined') return ''; // In the unit tests
  const query = new URLSearchParams(location.search);
  const invited = query.get('try')?.trim() ?? '';
  if (query.has('try')) {
    query.delete('try');
    const rest = query.toString().replace(/=(?=&|$)/g, '');
    history.replaceState(history.state, '', `${location.pathname}${rest && `?${rest}`}${location.hash}`);
  }
  try {
    if (!invited) return localStorage.getItem(KEY) ?? '';
    localStorage.setItem(KEY, invited);
  } catch {
    // Private browsing: the code holds until the app is closed
  }
  arrived = invited !== '';
  return invited;
}

const code = readCode();

/** This phone reads real receipts. It never changes while the app is open. */
export const TESTER = code !== '' && SERVER !== '';

export const ask = (path: string, more: RequestInit = {}, headers: Record<string, string> = {}) => fetch(SERVER + path, { ...more, headers: { Authorization: `Bearer ${encodeURIComponent(code)}`, ...headers } });

/** The server said that it does not know the code. */
export const invite = { unknown: false };

/** After opening a link: is its code known? When the server does not answer, nobody can tell yet. */
export async function checkInvite(onUnknown: () => void) {
  if (!TESTER || !arrived) return;
  arrived = false;
  const response = await ask('/health').catch(() => null);
  if (response?.status !== 401) return;
  invite.unknown = true;
  onUnknown();
}

/** Forgets the code and opens the app with the samples. What the tester had stays on the phone, for a link that works. */
export function lookAround() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Then it was never kept
  }
  history.replaceState(null, '', location.pathname + location.search);
  location.reload();
}

/** What the fake reader has to pretend. Only the test control changes it, and a real server does not listen. */
export const pretend = { fake: FAKE_IDS[0]! as Fake, shelf: SHELF_FAKE_IDS[0]! as ShelfFake, on: typeof location !== 'undefined' && new URLSearchParams(location.search).has('test') };

export const sendPhoto = (photo: Blob, signal: AbortSignal) =>
  ask(`/receipts${pretend.on ? `?fake=${pretend.fake}` : ''}`, { method: 'POST', body: photo, signal });

const ofShelf = () => (pretend.on ? `?fake=${pretend.shelf}` : '');
export const sendShelf = (photo: Blob, signal: AbortSignal) => ask(`/shelves${ofShelf()}`, { method: 'POST', body: photo, signal });

/** The shop of a shelf that was read, as somebody typed it. It is not in the address, because addresses end up in logs. */
export const sendShop = (waiting: string, line: string, signal: AbortSignal) =>
  ask(`/shelves/${encodeURIComponent(waiting)}`, { method: 'POST', signal }, { 'X-Shop': encodeURIComponent(asPrinted(line)) });

/** The shops and places that testers snapped before, to suggest them. Without an answer there are none. */
export async function knownShops(signal: AbortSignal): Promise<string[]> {
  try {
    const { shops } = await (await ask('/shops', { signal })).json();
    return Array.isArray(shops) ? shops.filter(shop => typeof shop === 'string' && shop !== '') : [];
  } catch {
    return [];
  }
}
