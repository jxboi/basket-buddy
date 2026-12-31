import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { Animal } from '../art/Animal';
import { DownIcon } from '../art/Icons';
import { MapShop } from '../art/Shops';
import { ANIMAL_IDS, ANIMALS, type AnimalId, type ShopId } from '../data';
import { back, returnTo, type Route } from '../router';
import { PlaceName } from './ShopName';
import { chooseAnimal, deleteAccount, getState, hasAnimal, moreShops, totalCoins, unlock, update, useApp } from '../store';

// What comes up from the bottom over the profile

interface SheetProps {
  name: string;
  label: string;
  /** For a question that should not be missed. */
  alert?: boolean;
  /** The page under it. */
  home?: Route;
  children: ReactNode;
}

function Sheet({ name, label, alert = false, home = 'profile', children }: SheetProps) {
  const sheet = useRef<HTMLDivElement>(null);
  useEffect(() => sheet.current!.focus({ preventScroll: true }), []);
  return (
    <>
      <button type="button" className="cover dim" tabIndex={-1} aria-label="Close" onClick={() => back(home)} />
      <div ref={sheet} className={`from-below ${name}`} role={alert ? 'alertdialog' : 'dialog'} aria-modal="true" aria-label={label} tabIndex={-1}>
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

export function DeleteAccount() {
  return (
    <Sheet name="delete-account" label="Delete your account? Your receipts, coins and likes are deleted too" alert>
      <h2>Delete your account?</h2>
      <p>Your receipts, coins and likes are deleted too</p>
      <button type="button" className="main-button" onClick={() => back('profile')}>Keep it</button>
      <button type="button" className="main-button danger" onClick={() => returnTo('', () => update(deleteAccount, { resetDrafts: true }))}>Delete</button>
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
