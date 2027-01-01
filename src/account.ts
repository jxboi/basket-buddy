import { useSyncExternalStore } from 'react';
import { belongings, getState, newTester, pack, readBelongings, rebase, refreshed, signIn, update, type Belongings } from './store';
import { ask, TESTER } from './tester';

// A tester's account on the server. The phone keeps working from its own storage, and this keeps the two the same.
// How it decides is in docs/logic.md, section 5. Change that page in the same commit.

const KEY = 'basket-buddy/account/v1';
/** How long after a change it is sent, in milliseconds. */
const SOON = 800;
const PATIENCE = 12_000;

interface Phone {
  token: string;
  email: string;
  version: number;
  /** What the server and this phone had in common last, to tell what changed here since. */
  base: Belongings;
}

export interface Account {
  /** The server has a mailbox, so there are accounts. Nobody knows before it has answered. */
  open: boolean;
  /** The address that is signed in on this phone. */
  email: string | null;
  /** The server reads shelves too. What it said last is kept, so that the line for it does not come late on the opening screen. */
  shelves: boolean;
}

/** What can go wrong, as the server names it. `failed` is everything else. */
export type Problem = 'wrong' | 'old' | 'too-many' | 'failed';

let inMemory: string | null = null;
function read(): Phone | null {
  try {
    inMemory = localStorage.getItem(KEY);
  } catch {
    // Private browsing: it holds until the app is closed
  }
  try {
    const phone = JSON.parse(inMemory ?? 'null');
    const base = phone && readBelongings(phone.base);
    return base && typeof phone.token === 'string' && typeof phone.email === 'string' && Number.isInteger(phone.version) ? { ...phone, base } : null;
  } catch {
    return null;
  }
}
function write(phone: Phone | null) {
  inMemory = phone && JSON.stringify(phone);
  try {
    if (inMemory === null) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, inMemory);
  } catch {
    // As above
  }
  show({ email: phone?.email ?? null });
}

const SHELVES = 'basket-buddy/shelves';
function keepShelves(on: boolean) {
  try {
    if (on) localStorage.setItem(SHELVES, 'on');
    else localStorage.removeItem(SHELVES);
  } catch {
    // Then it comes a moment after the app opens
  }
  show({ shelves: on });
}
const hadShelves = () => {
  try {
    return localStorage.getItem(SHELVES) === 'on';
  } catch {
    return false;
  }
};

let account: Account = { open: false, email: TESTER ? read()?.email ?? null : null, shelves: TESTER ? hadShelves() : true };
const listeners = new Set<() => void>();
function show(change: Partial<Account>) {
  if (Object.entries(change).every(([key, value]) => account[key as keyof Account] === value)) return;
  account = { ...account, ...change };
  listeners.forEach(tell => tell());
}
export const getAccount = () => account;
export const useAccount = () => useSyncExternalStore(tell => {
  listeners.add(tell);
  return () => void listeners.delete(tell);
}, getAccount);

const send = (method: string, path: string, body?: object, token?: string) =>
  ask(path, { method, signal: AbortSignal.timeout(PATIENCE), ...(body && { body: JSON.stringify(body) }) }, { ...(body && { 'Content-Type': 'application/json' }), ...(token && { 'X-Account': token }) });

const problemOf = async (response: Response): Promise<Problem> => {
  const { problem } = await response.json().catch(() => ({}));
  return ['wrong', 'old', 'too-many'].includes(problem) ? problem : 'failed';
};

/** Asks for a mail with six numbers. */
export async function sendCode(email: string): Promise<Problem | null> {
  try {
    const response = await send('POST', '/account/code', { email });
    return response.ok ? null : await problemOf(response);
  } catch {
    return 'failed';
  }
}

/** Signs in with the six numbers. `then` says whether the account was there before, and has to call `join`. */
export async function enter(email: string, code: string): Promise<{ problem: Problem } | { known: boolean; join(): void }> {
  try {
    const response = await send('POST', '/account/sign-in', { email, code });
    if (!response.ok) return { problem: await problemOf(response) };
    const { token, data, version } = await response.json();
    const kept = data === null ? belongings(newTester()) : readBelongings(JSON.parse(data));
    // Something this version cannot read is never overwritten
    if (!kept || typeof token !== 'string' || !Number.isInteger(version)) return { problem: 'failed' };
    return {
      known: data !== null,
      join() {
        write({ token, email, version, base: kept });
        update(state => (data === null ? { ...state, signedIn: true, asked: true } : signIn({ ...state, account: kept })));
        later();
      },
    };
  } catch {
    return { problem: 'failed' };
  }
}

/** One tab at a time, so that they do not take turns to overwrite what they have in common. */
const alone = <T>(work: () => Promise<T>): Promise<T> => (navigator.locks ? navigator.locks.request(KEY, work) as Promise<T> : work());

const text = (what: Belongings) => JSON.stringify(belongings(what));

/** Makes the phone and the account the same. True when they are. */
export const sync = (): Promise<boolean> => alone(async () => {
  try {
    // Another phone can be quicker, and then it goes on from what that one kept
    for (let turn = 0; turn < 4; turn++) {
      let phone = read();
      if (!phone) return false;
      if (!refreshed().signedIn) {
        // The storage of the phone was damaged or lost. An empty phone must never empty the account.
        const response = await send('GET', '/account', undefined, phone.token);
        const kept = response.ok ? await response.json() : null;
        const theirs = kept && (kept.data === null ? belongings(newTester()) : readBelongings(JSON.parse(kept.data)));
        if (response.status === 403) write(null);
        if (!theirs) return false;
        phone = { ...phone, version: kept.version, base: theirs };
        write(phone);
        update(state => signIn({ ...state, account: theirs }));
      }
      const mine = belongings(refreshed());
      const changed = text(mine) !== text(phone.base) || phone.version === 0;
      const response = changed
        ? await send('PUT', '/account', { data: JSON.stringify(pack(mine)), version: phone.version }, phone.token)
        : await send('GET', '/account', undefined, phone.token);
      if (response.status === 403) {
        if ((await response.json().catch(() => ({}))).problem !== 'signed-out') return false;
        // The account was deleted on another phone. What is on this one stays.
        write(null);
        update(state => ({ ...state, signedIn: false }));
        return false;
      }
      if (!response.ok && response.status !== 409) return false;
      const { data, version } = await response.json();
      // While it was on its way, somebody can have signed out here
      if (read()?.token !== phone.token) return false;
      if (changed && response.ok) {
        write({ ...phone, version, base: mine });
        if (text(refreshed()) === text(mine)) return true;
        continue;
      }
      if (version === phone.version) {
        // Another tab can have changed something while it was on its way
        if (text(refreshed()) === text(mine)) return true;
        continue;
      }
      const theirs = data === null ? null : readBelongings(JSON.parse(data));
      if (!theirs) return false;
      update(state => rebase(state, phone.base, theirs));
      write({ ...phone, version, base: theirs });
      if (text(refreshed()) === text(theirs)) return true;
    }
  } catch {
    // Without internet the phone keeps it, and tries again later
  }
  return false;
});

let timer: ReturnType<typeof setTimeout> | undefined;
function later() {
  if (account.email === null) return;
  clearTimeout(timer);
  timer = setTimeout(sync, SOON);
}

/** Signs out on this phone. It fails when the last changes cannot be kept first, because the phone forgets them. */
export async function leave(): Promise<(() => void) | null> {
  const phone = read();
  if (phone && !(await sync())) return read() ? null : () => {}; // Deleted on another phone: what is here stays
  clearTimeout(timer);
  return () => {
    write(null);
    update(newTester, { resetDrafts: true });
    if (phone) send('DELETE', '/account/phone', undefined, phone.token).catch(() => {});
  };
}

/** Deletes the account on the server, and then everything here. */
export async function remove(): Promise<(() => void) | null> {
  const phone = read();
  try {
    if (phone && !(await send('DELETE', '/account', undefined, phone.token)).ok) return null;
  } catch {
    return null;
  }
  clearTimeout(timer);
  return () => {
    write(null);
    update(newTester, { resetDrafts: true });
  };
}

/** For the test control: this phone knows no account any more. */
export const forget = () => write(null);

/** When the app opens: are there accounts, and did another phone change something? */
export function startAccount(subscribe: (tell: () => void) => () => void) {
  if (!TESTER) return;
  let answered = false;
  const look = async () => {
    if (!account.open || !answered) {
      const said = await fetchHealth();
      if (said) {
        answered = true;
        if (said.accounts === true) show({ open: true });
        keepShelves(said.shelves === true);
      }
    }
    if (account.email !== null) await sync();
  };
  if (account.email === null && getState().signedIn) update(state => ({ ...state, signedIn: false }));
  let last = getState();
  subscribe(() => {
    // A receipt that is only looked at changes nothing
    const now = getState();
    if (text(now) !== text(last)) later();
    last = now;
  });
  window.addEventListener('storage', e => (e.key === KEY || e.key === null) && show({ email: read()?.email ?? null }));
  window.addEventListener('online', look);
  document.addEventListener('visibilitychange', () => !document.hidden && look());
  look();
}

const fetchHealth = async (): Promise<{ accounts?: unknown; shelves?: unknown } | null> => {
  try {
    const response = await send('GET', '/health');
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
};
