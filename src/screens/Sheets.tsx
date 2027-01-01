import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { getAccount, leave, remove } from '../account';
import { Animal } from '../art/Animal';
import { DownIcon } from '../art/Icons';
import { MapShop } from '../art/Shops';
import { ANIMAL_IDS, ANIMALS, shop, type AnimalId, type ShopId } from '../data';
import { useKeyboard } from '../keyboard';
import { back, isAt, returnTo, type Route } from '../router';
import { PlaceName } from './ShopName';
import { Address } from './SignIn';
import { chooseAnimal, deleteAccount, getState, hasAnimal, LONGEST_NAME, moreShops, nameTaken, renameShop, seenShop, signOut, totalCoins, unlock, update, useApp, yourName, type State } from '../store';
import { TESTER } from '../tester';

// What comes up from the bottom over the profile

interface SheetProps {
  name: string;
  label: string;
  /** For a question that should not be missed. */
  alert?: boolean;
  /** The page under it. */
  home?: Route;
  /** There is something to type in it. That has the focus, also after a tap beside it, and the sheet stands on the keyboard: this many pixels up. */
  typing?: { lift: number; tight: boolean };
  /** Something is on its way that cannot be called back, so it does not close. */
  busy?: boolean;
  children: ReactNode;
}

function Sheet({ name, label, alert = false, home = 'profile', typing, busy = false, children }: SheetProps) {
  const sheet = useRef<HTMLDivElement>(null);
  useEffect(() => void (typing || sheet.current!.focus({ preventScroll: true })), []);
  useEffect(() => {
    if (!busy) return;
    const stay = (e: KeyboardEvent) => e.key === 'Escape' && e.stopImmediatePropagation();
    window.addEventListener('keydown', stay, true);
    return () => window.removeEventListener('keydown', stay, true);
  }, [busy]);
  return (
    <>
      <button type="button" className="cover dim" tabIndex={-1} aria-label="Close" onClick={() => busy || back(home)} />
      <div
        ref={sheet} className={`from-below ${name}${typing?.tight ? ' tight' : ''}`} role={alert ? 'alertdialog' : 'dialog'} aria-modal="true" aria-label={label} tabIndex={-1}
        style={typing?.lift ? { paddingBottom: typing.lift } : undefined}
        onMouseDown={typing && (e => (e.target as Element).tagName !== 'INPUT' && e.preventDefault())}
      >
        {children}
      </div>
    </>
  );
}

/** Every visited shop that is not on the map. */
export function MoreShops({ onPick }: { onPick(id: ShopId): void }) {
  // As it was when it opened, so that a picked shop does not leave a hole while the sheet closes
  const [shops] = useState(() => moreShops(getState()));
  return (
    <Sheet name="more-shops" label="More shops">
      <button type="button" className="close" aria-label="More shops. Close" onClick={() => back('profile')}>More shops<DownIcon /></button>
      <div className="grid">
        {shops.map(({ id, name, colour }) => (
          <button key={id} type="button" aria-label={`${name}. Put it back on the map`} onClick={() => onPick(id)}>
            <MapShop colour={colour} wall="#FFFFFF" />
            <PlaceName id={id} on="map" />
          </button>
        ))}
      </div>
    </Sheet>
  );
}

/** Another name for a shop. Its printed one is a tap away once it was changed. */
export function RenameShop({ id, onSaved }: { id: ShopId; onSaved(before: string): void }) {
  const home = 'profile/rename';
  // As it was when the sheet opened, so that nothing changes while it closes
  const [changed] = useState(() => yourName(id) !== undefined);
  const [text, setText] = useState(() => seenShop(id).name);
  const [taken, setTaken] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const typing = useKeyboard(field);
  useLayoutEffect(() => {
    field.current!.focus({ preventScroll: true });
    field.current!.select();
  }, []);
  const printed = shop(id).name;
  const ready = text.trim() !== '';

  const write = (text: string) => {
    setText(text);
    setTaken(false);
  };
  const save = () => {
    if (!ready || !isAt(`${home}/${encodeURIComponent(id)}`)) return;
    if (nameTaken(getState(), id, text)) return setTaken(true);
    const before = seenShop(id).name;
    update(s => renameShop(s, id, text));
    if (seenShop(id).name !== before) onSaved(before);
    back(home);
  };

  return (
    <Sheet name="rename-shop" label="Rename this shop" home={home} typing={typing}>
      <button type="button" className="close" aria-label="Rename this shop. Close" onClick={() => back(home)}>Rename this shop<DownIcon /></button>
      <div className="fields">
        <input
          ref={field} type="text" autoComplete="off" autoCorrect="off" autoCapitalize="words" spellCheck={false} enterKeyHint="done" maxLength={LONGEST_NAME}
          aria-label="Name of the shop" aria-invalid={taken || undefined} aria-describedby={taken ? 'taken' : undefined}
          value={text} onChange={e => write(e.target.value === printed ? printed : e.target.value.slice(0, LONGEST_NAME))}
          onKeyDown={e => {
            if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
            e.preventDefault();
            save();
          }}
        />
        <p id="taken" className="taken" role="alert">{taken && 'You already have a shop with this name'}</p>
        {changed && <button type="button" className="printed" onClick={() => write(printed)}><span>On the receipt: <u>{printed}</u></span></button>}
        <button type="button" className="main-button" aria-disabled={!ready} onClick={save}>Save</button>
      </div>
    </Sheet>
  );
}

const nameOf = (id: AnimalId) => id[0]!.toUpperCase() + id.slice(1);
/** The button comes up where an animal was, so the second half of a double tap could buy one. */
const NOT_YET = 500;

/** All animals. The ones that are not unlocked yet are grey, with their price. */
export function Animals() {
  const state = useApp();
  const [asked, setAsked] = useState<AnimalId | null>(null);
  const askedAt = useRef(0);
  const [fresh, setFresh] = useState<AnimalId | null>(null);
  const [news, setNews] = useState('');
  const grid = useRef<HTMLDivElement>(null);
  const coins = totalCoins(state);
  const missing = asked ? ANIMALS[asked] - coins : 0;

  const tap = (id: AnimalId) => {
    setNews('');
    if (hasAnimal(state, id)) {
      update(s => chooseAnimal(s, id));
      setFresh(id);
      return setAsked(null);
    }
    askedAt.current = performance.now();
    setFresh(null);
    setAsked(asked === id ? null : id);
  };
  const buy = (e: MouseEvent) => {
    if (!asked || (e.detail && performance.now() - askedAt.current < NOT_YET)) return;
    update(s => unlock(s, asked));
    setFresh(asked);
    setAsked(null);
    setNews(`${nameOf(asked)} unlocked. ${coins - ANIMALS[asked]} coins left`);
    // The button goes away, so the keyboard goes on from the animal
    grid.current!.querySelector<HTMLElement>(`[data-animal="${asked}"]`)!.focus({ preventScroll: true });
  };

  return (
    <Sheet name={asked ? 'animals asking' : 'animals'} label="Pick your animal">
      <h2>Pick your animal</h2>
      <div ref={grid} className="pets">
        {ANIMAL_IDS.map(id => {
          const has = hasAnimal(state, id);
          const mine = state.animal === id;
          return (
            <button
              key={id} type="button" data-animal={id} aria-pressed={mine} onClick={() => tap(id)}
              className={['pet', !has && 'locked', mine && 'mine', asked === id && 'asked', fresh === id && 'fresh'].filter(Boolean).join(' ')}
              aria-label={has ? `${nameOf(id)}, unlocked${mine ? ', in use' : ''}` : `${nameOf(id)}, locked, ${ANIMALS[id]} coins`}
            >
              <span className="ring"><Animal id={id} still /></span>
              <span className="price">{!has && ANIMALS[id]}</span>
            </button>
          );
        })}
      </div>
      {asked && missing <= 0 && <button type="button" className="main-button" onClick={buy}>Unlock for {ANIMALS[asked]} coins</button>}
      <p className={asked && missing > 0 ? 'missing-coins' : 'spoken'} role="status">
        {asked && missing > 0 ? `${missing} more coins to go` : news}
      </p>
    </Sheet>
  );
}

/** Something about the account that the server has to agree to first. With the samples there is none to ask. */
function useServer(work: () => Promise<(() => void) | null>, pretend: (state: State) => State, canStop = false) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const open = useRef(true);
  useEffect(() => {
    open.current = true;
    return () => void (open.current = false);
  }, []);
  const run = async () => {
    if (busy) return;
    if (!TESTER) return returnTo('', () => update(pretend, { resetDrafts: true }));
    setBusy(true);
    setFailed(false);
    const done = await work();
    // The shopper closed the sheet, and stays
    if (canStop && !open.current) return;
    setBusy(false);
    if (!done) return setFailed(true);
    returnTo('', done);
  };
  return { busy, failed, run };
}

export function SignOut() {
  // As it was when the sheet opened, so that nothing changes while it closes
  const [{ email }] = useState(getAccount);
  const { busy, failed, run } = useServer(leave, signOut, true);
  return (
    <Sheet name="sign-out" label="Sign out?" alert>
      <h2>Sign out?</h2>
      <p role="status">{failed ? "I can't sign you out right now. Your last receipts are only on this phone" : email ? <>Your receipts are safe with <Address of={email} /></> : 'Your receipts come back when you sign in'}</p>
      <button type="button" className="main-button" aria-disabled={busy} onClick={run}>Sign out</button>
      <button type="button" className="main-button stay" onClick={() => back('profile')}>Stay</button>
    </Sheet>
  );
}

export function DeleteAccount() {
  const { busy, failed, run } = useServer(remove, deleteAccount);
  return (
    <Sheet name="delete-account" label="Delete your account? Your receipts, coins and likes are deleted too" alert busy={busy}>
      <h2>Delete your account?</h2>
      <p role="status">{failed ? "I can't delete it right now. Try again later" : 'Your receipts, coins and likes are deleted too'}</p>
      <button type="button" className="main-button" aria-disabled={busy} onClick={() => busy || back('profile')}>Keep it</button>
      <button type="button" className="main-button danger" aria-disabled={busy} onClick={run}>Delete</button>
    </Sheet>
  );
}

/** Over an opened receipt, which is at `home`. */
export function DeleteReceipt({ home, onDelete }: { home: Route; onDelete(): void }) {
  useEffect(() => {
    // Only the sheet closes, not also the receipt under it
    const close = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopImmediatePropagation();
      back(home);
    };
    window.addEventListener('keydown', close, true);
    return () => window.removeEventListener('keydown', close, true);
  }, [home]);
  return (
    <Sheet name="delete-receipt" label="Delete this receipt? You keep your coins" home={home} alert>
      <h2>Delete this receipt?</h2>
      <p>You keep your coins</p>
      <button type="button" className="main-button" onClick={() => back(home)}>Keep it</button>
      <button type="button" className="main-button danger" onClick={onDelete}>Delete</button>
    </Sheet>
  );
}
