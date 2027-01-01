import { useAccount } from '../account';
import { useContext, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as Press } from 'react';
import { PickPhoto } from './PhotoPicker';
import { Animal } from '../art/Animal';
import { BackIcon, BinIcon, PawIcon, PencilIcon, PlusIcon, ReceiptIcon, ShopIcon, SignInIcon, SignOutIcon } from '../art/Icons';
import { MapShop, ShopOutline } from '../art/Shops';
import { NO_SHOP, type ShopId } from '../data';
import { useDrag } from '../drag';
import { fromShare, inside, isFree, nudge, plusSpot, road, roadPath, settle, spotsFor, toShare, type Size, type Spots } from '../map';
import { calm, hop, useGlide } from '../motion';
import { back, go, isAt, isBelow, leaveScreen, returnTo, underOverlay } from '../router';
import { useSize } from '../size';
import { allShops, bringBack, moreShops, seenArrivals, receiptsFrom, seenShop, setPlaces, shopRoute, SLOTS, takeOff, totalCoins, update, useApp, type Place, type State } from '../store';
import { CoinTag } from './CoinTag';
import { LikedItems } from './LikedItems';
import { MyReceipts } from './MyReceipts';
import { OpenedReceipt } from './OpenedReceipt';
import { Screen } from './Screen';
import { PlaceName } from './ShopName';
import { ShopReceipts } from './ShopReceipts';
import { TESTER } from '../tester';
import { Animals, DeleteAccount, MoreShops, RenameShop, SignOut } from './Sheets';

const STEPS: Record<string, [number, number]> = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] };
/** A new shop pops up once the shopper has seen the map without it. */
const ARRIVE = 700;
/** Two shakes. */
const SHAKE = 650;

/** The profile opens on Receipts. Without `open` it is the map of Shops, which its menus and sheets belong to. */
type Open = 'likes' | 'receipts' | 'remove' | 'rename' | 'menu' | 'shops' | 'me' | 'animals' | 'sign-out' | 'delete';
const ON_TOP: readonly (Open | undefined)[] = ['menu', 'shops', 'me', 'animals', 'sign-out', 'delete'];
const FROM_ANIMAL: readonly (Open | undefined)[] = ['me', 'animals', 'sign-out', 'delete'];

interface ProfileProps {
  open?: Open;
  /** The shop whose receipts lie on top. The map stays as it is underneath. */
  at?: ShopId;
  /** The id of the receipt that lies open over those. */
  receipt?: string;
  /** The sheet that asks before deleting that one is open. */
  asking?: boolean;
  /** The shop that gets another name on the sheet. */
  naming?: ShopId;
}

export function Profile({ open, at: visiting, receipt, asking = false, naming }: ProfileProps) {
  const pick = useContext(PickPhoto);
  const state = useApp();
  const accounts = useAccount();
  const [map, size] = useSize<HTMLElement>();
  const [landed, setLanded] = useState<ShopId | null>(null);
  const [news, setNews] = useState('');
  const covered = ON_TOP.includes(open) || naming !== undefined;
  // The shops can be tapped one after the other, until "Done"
  const choosing = open === 'remove' || open === 'rename';
  const under = FROM_ANIMAL.includes(open) ? underOverlay() : undefined;
  const likes = open === 'likes' || under === 'profile/likes';
  const receipts = open === 'receipts' || under === 'profile/receipts';
  const onMap = !likes && !receipts;

  const plus = useRef<HTMLButtonElement>(null);
  const animal = useRef<HTMLButtonElement>(null);
  const tabs = useRef<HTMLElement>(null);
  // The keyboard goes on from the button that opened it
  const wasOpen = useRef(open);
  useEffect(() => {
    const was = wasOpen.current;
    wasOpen.current = open;
    if (was === open || ON_TOP.includes(open)) return;
    if (FROM_ANIMAL.includes(was)) {
      animal.current?.focus({ preventScroll: true });
    } else if (open === 'likes' || open === 'receipts' || was === 'likes' || was === 'receipts') {
      tabs.current?.querySelector<HTMLElement>('[aria-pressed=true]')?.focus({ preventScroll: true });
    } else if (!open || choosing) {
      plus.current?.focus({ preventScroll: true });
    }
  }, [open]);
  const wasNaming = useRef(naming);
  useEffect(() => {
    if (wasNaming.current && !naming) map.current!.querySelector<HTMLElement>(`[data-shop="${CSS.escape(wasNaming.current)}"]`)?.focus({ preventScroll: true });
    wasNaming.current = naming;
  }, [naming]);
  const wasVisiting = useRef(visiting);
  useEffect(() => {
    // Its shop is gone from the map when the only receipt from there was deleted
    if (wasVisiting.current && !visiting && state.map.includes(wasVisiting.current)) map.current!.querySelector<HTMLElement>(`[data-shop="${CSS.escape(wasVisiting.current)}"]`)?.focus({ preventScroll: true });
    wasVisiting.current = visiting;
  }, [visiting]);
  useEffect(() => {
    if (!open || (open === 'receipts' && !receipt)) return;
    const close = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && back(receipt ? 'profile/receipts' : naming ? 'profile/rename' : 'profile');
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open, receipt, naming]);

  const remove = (id: ShopId) => {
    // Without a shop there is nothing left to remove
    if (state.map.length === 1) back('profile');
    setLanded(null);
    update(s => takeOff(size ? keepPlaces(s, size) : s, id));
    setNews(`${seenShop(id).name} is off the map. It is under More shops`);
    plus.current?.focus({ preventScroll: true });
  };

  const bring = (id: ShopId) => {
    if (!size) return;
    update(s => {
      const before = spotsFor(s.map, s.places, size);
      const { state: next, madeRoom } = bringBack(s, id);
      const others = next.map.filter(other => other !== id).map(other => before[other]!);
      const old = s.places[id];
      // Its old place, or else the place of the shop that made room for it. The map finds the nearest free one itself.
      const taken = !old || !isFree(fromShare(old, size), others, size);
      const place = taken && madeRoom ? toShare(before[madeRoom]!, size) : old;
      return keepPlaces({ ...next, places: { ...next.places, ...sharesOf(before, size), [id]: place } }, size);
    });
    setLanded(id);
    setNews(`${seenShop(id).name} is back on the map`);
    back('profile');
  };

  const from = visiting === undefined ? [] : receiptsFrom(state, visiting);
  const opened = (receipts ? state.receipts : from).find(r => r.id === receipt);

  const shopPage = visiting === undefined ? undefined : shopRoute(visiting);
  // With only one receipt there is no page to choose from, unless the others were just deleted there
  const paged = shopPage !== undefined && (from.length > 1 || !receipt || isBelow(shopPage));
  const home = receipts ? 'profile/receipts' : paged ? shopPage : 'profile';

  return (
    <>
      <Screen name={`profile${open ? ` with-${open}` : ''}`} label="Your profile" covered={visiting !== undefined || !!opened}>
        <header inert={covered}>
          <button type="button" className="icon-button" aria-label="Back" onClick={() => leaveScreen('')}><BackIcon /></button>
          <button ref={animal} type="button" className="portrait" aria-label={`Your ${state.animal}. Animals and account`} aria-expanded={open === 'me'} onClick={() => go('profile/me')}>
            <Animal id={state.animal} />
          </button>
          <CoinTag coins={totalCoins(state)} />
        </header>
        <nav className="profile-tabs" aria-label="Profile" ref={tabs} inert={covered || choosing}>
          {/* The phone's own back leads from the other two to Receipts */}
          <button type="button" aria-pressed={receipts} onClick={() => !receipts && returnTo('profile/receipts')}>Receipts</button>
          <button type="button" aria-pressed={likes} onClick={() => !likes && go('profile/likes', { replace: !receipts })}>Likes</button>
          <button type="button" aria-pressed={onMap} onClick={() => !onMap && go('profile', { replace: !receipts })}>Shops</button>
        </nav>
        <div className="layers" inert={covered}>
          {likes && (
            <section className="likes" aria-labelledby="likes-title">
              <h1 id="likes-title">Items I like</h1>
              <LikedItems />
            </section>
          )}
          {receipts && <MyReceipts opened={opened?.id} />}
          <section ref={map} className="map" aria-labelledby="shops-title" inert={!onMap}>
            {size && <Shops size={size} shown={onMap} removing={open === 'remove'} renaming={open === 'rename'} onRemove={remove} landed={landed} setLanded={setLanded} setNews={setNews} />}
            <h1 id="shops-title">Shops I visited</h1>
          </section>
        </div>
        {(open === 'menu' || open === 'me') && <button type="button" className="cover" tabIndex={-1} aria-label="Close the menu" onClick={() => back('profile')} />}
        {onMap && (
          <button
            ref={plus} type="button" className={`glass plus${open === 'menu' ? ' open' : ''}${choosing ? ' done' : ''}`} inert={covered && open !== 'menu'}
            aria-label={open === 'menu' ? 'Close the menu' : choosing ? 'Done' : 'Options'} aria-expanded={choosing ? undefined : open === 'menu'}
            onClick={() => (open ? back('profile') : go('profile/menu'))}
          >
            <PlusIcon />
            <span aria-hidden="true">Done</span>
          </button>
        )}
        {/* What a menu leads to takes its place, so that the way back leads to the map */}
        {open === 'menu' && (
          <div className="glass menu" role="group" aria-label="Options">
            <button type="button" onClick={pick}><ReceiptIcon />Snap a receipt</button>
            {moreShops(state).length > 0 && (
              <button type="button" onClick={() => go('profile/shops', { replace: true })}><ShopIcon />More shops</button>
            )}
            {state.map.length > 0 && (
              <button type="button" onClick={() => go('profile/rename', { replace: true })}><PencilIcon />Rename a shop</button>
            )}
            {state.map.length > 0 && (
              <button type="button" onClick={() => go('profile/remove', { replace: true })}><ShopIcon minus />Remove a shop</button>
            )}
          </div>
        )}
        {open === 'me' && (
          <div className="glass menu mine" role="group" aria-label="You">
            <button type="button" onClick={() => go('profile/animals', { replace: true })}><PawIcon />Pick your animal</button>
            {state.signedIn ? (
              <>
                <button type="button" onClick={() => go('profile/sign-out', { replace: true })}><SignOutIcon />Sign out</button>
                <button type="button" className="danger" onClick={() => go('profile/delete', { replace: true })}><BinIcon red />Delete account</button>
              </>
            ) : (!TESTER || accounts.open) && (
              <button type="button" onClick={() => go('sign-in', { replace: true, home: receipts ? 'profile/receipts' : likes ? 'profile/likes' : 'profile' })}><SignInIcon />Sign in</button>
            )}
          </div>
        )}
        {open === 'shops' && <MoreShops onPick={bring} />}
        {naming !== undefined && (
          <RenameShop
            key={naming} id={naming}
            onSaved={before => {
              setLanded(naming);
              setNews(`${before} is now ${seenShop(naming).name}`);
            }}
          />
        )}
        {open === 'animals' && <Animals />}
        {open === 'sign-out' && <SignOut />}
        {open === 'delete' && <DeleteAccount />}
        <p className="spoken" role="status">{news}</p>
      </Screen>
      {visiting !== undefined && paged && <ShopReceipts key={visiting} id={visiting} opened={opened?.id} />}
      {opened && <OpenedReceipt key={opened.id} receipt={opened} at={receipts ? `profile/receipts/${opened.id}` : shopRoute(opened.shop, opened.id)} home={home} after={paged && from.length < 2 ? 'profile' : home} asking={asking} />}
    </>
  );
}

const sharesOf = (spots: Spots, size: Size): Spots =>
  Object.fromEntries(Object.entries(spots).map(([id, spot]) => [id, toShare(spot!, size)]));

/** Keeps every shop where it is drawn, so that moving one never moves another. */
const keepPlaces = (s: State, size: Size) => setPlaces(s, sharesOf(spotsFor(s.map, s.places, size), size));

const at = ({ x, y }: Place) => ({ '--x': x.toFixed(2), '--y': y.toFixed(2) }) as CSSProperties;

interface MapProps {
  size: Size & { unit: number };
  /** The map is the open tab. A new shop waits until somebody can see it arrive. */
  shown: boolean;
  /** Each shop has a minus. */
  removing: boolean;
  /** Each shop has a pencil, and a tap on it opens the sheet with its name. */
  renaming: boolean;
  onRemove(id: ShopId): void;
  landed: ShopId | null;
  setLanded(id: ShopId | null): void;
  setNews(text: string): void;
}

function Shops({ size, shown, removing, renaming, onRemove, landed, setLanded, setNews }: MapProps) {
  const pick = useContext(PickPhoto);
  const state = useApp();
  const drag = useDrag();
  const [held, setHeld] = useState<{ id: ShopId; place: Place } | null>(null);
  const [greeted, setGreeted] = useState(false);
  const [shaking, setShaking] = useState(false);
  useEffect(() => {
    if (!removing) return;
    setGreeted(true);
    setShaking(true);
    const timer = setTimeout(() => setShaking(false), SHAKE);
    return () => {
      clearTimeout(timer);
      setShaking(false);
    };
  }, [removing]);

  // They say hello once, not each time the tab opens
  const wasShown = useRef(shown);
  useEffect(() => {
    if (wasShown.current && !shown) setGreeted(true);
    wasShown.current = shown;
  }, [shown]);

  // With reduced motion a new shop is simply there
  const shops = allShops(state);
  const { arrived } = state;
  const waiting = (id: ShopId) => !calm() && arrived.includes(id);
  useEffect(() => {
    if (!shown || !arrived.length) return;
    const timer = setTimeout(() => {
      update(s => seenArrivals(keepPlaces(s, size)));
      setLanded(arrived.at(-1)!);
      setNews(`${arrived.map(id => seenShop(id).name).join(' and ')} is on the map`);
    }, calm() ? 0 : ARRIVE);
    return () => clearTimeout(timer);
  }, [shown, arrived, size]);

  const placed = spotsFor(state.map, state.places, size);
  const spots: Spots = {};
  for (const id of state.map) if (!waiting(id)) spots[id] = held?.id === id ? held.place : placed[id]!;
  const path = useGlide(road(spots, state.places, size), 280, held !== null);

  const others = (id: ShopId) => state.map.filter(other => other !== id).map(other => placed[other]!);

  const tapShop = (id: ShopId, el: Element) => {
    setGreeted(true);
    setLanded(null);
    if (removing) return hop(el.querySelector('.lift')!);
    // Only the first of two quick taps opens something
    if (renaming) return void (isAt('profile/rename') && go(`profile/rename/${encodeURIComponent(id)}`));
    if (!isAt('profile')) return;
    const [first, more] = receiptsFrom(state, id);
    if (first) go(shopRoute(id, more ? undefined : first.id));
  };

  const dropShop = (id: ShopId, place: Place) => {
    update(s => setPlaces(keepPlaces(s, size), { [id]: toShare(place, size) }));
    setLanded(id);
  };

  const grab = (id: ShopId) => (e: Press<HTMLElement>) => {
    const from = placed[id]!;
    const el = e.currentTarget;
    let place = from;
    drag.start(e, {
      onMove(dx, dy) {
        place = inside({ x: from.x + dx / size.unit, y: from.y + dy / size.unit }, size);
        setGreeted(true);
        setLanded(null);
        setHeld({ id, place });
      },
      onTap: () => tapShop(id, el),
      onEnd(tap) {
        setHeld(null);
        if (!tap) dropShop(id, settle(place, others(id), size) ?? from);
      },
    });
  };

  const pressKey = (id: ShopId) => (e: KeyboardEvent) => {
    const step = STEPS[e.key];
    if (!step) return;
    e.preventDefault();
    setGreeted(true);
    dropShop(id, nudge(placed[id]!, ...step, others(id), size));
  };

  return (
    <>
      <svg className="ground" aria-hidden="true" viewBox={`0 0 ${size.w} ${size.h}`} fill="none">
        <path className="road" d={roadPath(path)} stroke="#F6E2B0" strokeWidth="38" strokeLinejoin="round" />
      </svg>
      <p id="shop-help" hidden>Arrow keys move it.</p>
      {shops.map(({ id, colour }, i) => {
        // A shop that is not on the map waits out of sight in the plus button. It shrinks into it, and comes out of it again.
        const spot = spots[id];
        const isHeld = held?.id === id;
        // While a new one is on its way the others stand still, so that no hop is cut off
        const mood = !spot ? 'away' : isHeld ? 'held' : shaking ? 'shaking' : landed === id ? 'landed' : greeted || landed || arrived.length ? '' : 'hello';
        return (
          <button
            key={id} type="button" className={`shop ${mood}`} data-shop={id} aria-describedby="shop-help"
            style={{ ...at(spot ?? plusSpot(size)), '--wait': `${0.3 + i * 0.12}s` } as CSSProperties}
            onPointerDown={spot && grab(id)} onClick={e => spot && !drag.isEcho() && tapShop(id, e.currentTarget)} onKeyDown={spot && pressKey(id)}
          >
            <MapShop colour={colour} held={isHeld} minus={removing && !isHeld && spot !== undefined} pencil={renaming && !isHeld && spot !== undefined} />
            {renaming && <span className="spoken">Rename </span>}
            <PlaceName id={id} on="map" />
          </button>
        );
      })}
      {removing && shops.map(({ id, name }) => spots[id] && held?.id !== id && (
        <button key={id} type="button" className="minus" style={at(spots[id])} aria-label={`Remove ${name}`} onClick={() => onRemove(id)} />
      ))}
      {state.receipts.every(receipt => receipt.shop === NO_SHOP) && (
        <button type="button" className="shop first" style={at(fromShare(SLOTS[0], size))} aria-label="Your first shop will stand here. Snap a receipt" onClick={pick}>
          <ShopOutline />
          <b>+?</b>
        </button>
      )}
    </>
  );
}
