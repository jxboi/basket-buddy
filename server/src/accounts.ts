import { Database } from 'bun:sqlite';
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

// Who can sign in, and what they keep. The rules in here are in docs/logic.md. Change that page in the same commit.

/** How long a code works. */
const CODE_LASTS = 10 * 60_000;
/** Wrong tries before a code is worth nothing. */
const TRIES = 5;
const HOUR = 3_600_000;
/** The most codes in an hour for one address and for one invite, and in a day for everybody. A free Gmail sends no more than 500 mails. */
const MOST = { address: 5, invite: 10, day: 200 };

/** What an account keeps, as text of the app. The server never looks into it. */
export interface Kept {
  data: string | null;
  /** Goes up with every change, so that two phones do not undo each other. */
  version: number;
}

export type Wrong = 'wrong' | 'old' | 'too-many';

const hash = (text: string) => createHash('sha256').update(text).digest('hex');

/** The address in one spelling, or null when it is none. Nothing that could make two of it, or a line of its own. */
export function addressOf(text: unknown): string | null {
  if (typeof text !== 'string') return null;
  const address = text.trim().toLowerCase();
  return address.length <= 254 && /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]+$/.test(address) ? address : null;
}

export class Accounts {
  private db: Database;
  /** Only in memory. After a restart people ask for a new one. */
  private codes = new Map<string, { code: string; until: number; tries: number }>();
  private pick: () => string;
  private most: typeof MOST;
  private sent: { to: string; invite: string; at: number }[] = [];

  /** `pick` makes a code. The stand-in mailbox costs nothing, so it has no limits. */
  constructor(path: string, { pick = () => String(randomInt(1_000_000)).padStart(6, '0'), most = MOST } = {}) {
    this.pick = pick;
    this.most = most;
    mkdirSync(dirname(path), { recursive: true });
    this.db = new Database(path);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;
      PRAGMA secure_delete = ON;
      CREATE TABLE IF NOT EXISTS accounts (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE, data TEXT, version INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS phones (token TEXT PRIMARY KEY, account INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE);
    `);
  }

  /** A new code for this address, or null when there were too many. An earlier one stops working. */
  newCode(address: string, invite: string, now: Date): string | null {
    const at = now.getTime();
    this.sent = this.sent.filter(s => s.at > at - 24 * HOUR);
    for (const [to, { until }] of this.codes) if (until <= at - HOUR) this.codes.delete(to);
    const lately = this.sent.filter(s => s.at > at - HOUR);
    if (lately.filter(s => s.to === address).length >= this.most.address || lately.filter(s => s.invite === invite).length >= this.most.invite || this.sent.length >= this.most.day) return null;
    this.sent.push({ to: address, invite, at });
    const code = this.pick();
    this.codes.set(address, { code, until: at + CODE_LASTS, tries: 0 });
    return code;
  }

  /** The right code signs in, and makes the account when there is none. It works once. */
  signIn(address: string, code: string, now: Date): Wrong | (Kept & { token: string }) {
    const known = this.codes.get(address);
    if (!known) return 'old';
    if (known.until <= now.getTime()) return 'old';
    if (known.tries >= TRIES) return 'too-many';
    if (known.code !== code) return ++known.tries >= TRIES ? 'too-many' : 'wrong';
    this.codes.delete(address);
    this.db.query('INSERT INTO accounts (email) VALUES (?) ON CONFLICT DO NOTHING').run(address);
    const { id, data, version } = this.db.query('SELECT id, data, version FROM accounts WHERE email = ?').get(address) as Kept & { id: number };
    const token = randomBytes(32).toString('base64url');
    // Whoever reads the file cannot sign in with it
    this.db.query('INSERT INTO phones (token, account) VALUES (?, ?)').run(hash(token), id);
    return { token, data, version };
  }

  private who(token: string): (Kept & { id: number }) | null {
    return this.db.query('SELECT id, data, version FROM accounts JOIN phones ON account = id WHERE token = ?').get(hash(token)) as (Kept & { id: number }) | null;
  }

  /** Null when this phone is not signed in, or no longer. */
  read(token: string): Kept | null {
    const found = this.who(token);
    return found && { data: found.data, version: found.version };
  }

  /** Keeps `data` when nothing changed since `version`. Otherwise it answers with what there is. */
  keep(token: string, data: string, version: number): { kept: boolean; now: Kept } | null {
    const found = this.who(token);
    if (!found) return null;
    const { changes } = this.db.query('UPDATE accounts SET data = ?, version = version + 1 WHERE id = ? AND version = ?').run(data, found.id, version);
    return changes ? { kept: true, now: { data, version: version + 1 } } : { kept: false, now: { data: found.data, version: found.version } };
  }

  /** Only this phone. */
  signOut(token: string) {
    this.db.query('DELETE FROM phones WHERE token = ?').run(hash(token));
  }

  /** The address, everything it kept, and every phone that is signed in. */
  remove(token: string) {
    const found = this.who(token);
    if (!found) return;
    this.db.query('DELETE FROM accounts WHERE id = ?').run(found.id);
    // Otherwise it stays in the log of the database for a while
    this.db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
  }

  close() {
    this.db.close();
  }
}
