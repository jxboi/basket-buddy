import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as Press, type RefObject } from 'react';
import { Dog } from '../art/Dog';
import { DownIcon, PlusIcon, ReceiptIcon, ShopIcon } from '../art/Icons';
import { MapShop, ShopOutline } from '../art/Shops';
import { SHOPS, shop, type ShopId } from '../data';
import { useDrag } from '../drag';
import { fromShare, inside, isFree, nudge, plusSpot, road, roadPath, settle, spotsFor, toShare, type Size, type Spots } from '../map';
import { calm, useGlide } from '../motion';
import { back, go } from '../router';
import { bringBack, getState, moreShops, seenArrivals, setPlaces, SLOTS, takeOff, totalCoins, update, useApp, type Place, type State } from '../store';
import { CoinTag } from './CoinTag';
import { BackArrow, Screen } from './Screen';

const STEPS: Record<string, [number, number]> = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] };
/** A new shop pops up once the shopper has seen the map without it. */
const ARRIVE = 700;

/** `open` is what lies on top of the map. */
export function Profile({ open }: { open?: 'menu' | 'shops' }) {
  const state = useApp();
  const hello = state.name ? `Hi, ${state.name}!` : 'Hi there!';
  const title = useFit(hello);
  const [map, size] = useMapSize();
  const [landed, setLanded] = useState<ShopId | null>(null);
  const [news, setNews] = useState('');

  const plus = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(open);
  useEffect(() => {
    if (wasOpen.current && !open) plus.current!.focus({ preventScroll: true });
    wasOpen.current = open;
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const close = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && back('profile');
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);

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
    setNews(`${shop(id).name} is back on the map`);
    back('profile');
  };

  return (
    <Screen name="profile" label="Your profile">
      <header inert={open !== undefined}>
        <BackArrow home="" />
        <span className="portrait" role="img" aria-label="Your dog"><Dog /></span>
        <h1 ref={title}>{hello}</h1>
        <CoinTag coins={totalCoins(state)} />
      </header>
      <ShopMap map={map} size={size} covered={open !== undefined} landed={landed} setLanded={setLanded} setNews={setNews} plus={plus} />
      {open === 'menu' && <button type="button" className="cover" tabIndex={-1} aria-label="Close the menu" onClick={() => back('profile')} />}
      <button
        ref={plus} type="button" className={open === 'menu' ? 'glass plus open' : 'glass plus'} inert={open === 'shops'}
        aria-label={open === 'menu' ? 'Close the menu' : 'Options'} aria-expanded={open === 'menu'}
        onClick={() => (open ? back('profile') : go('profile/menu'))}
      >
        <PlusIcon />
      </button>
      {open === 'menu' && (
        // Both take the place of the menu, so that the way back leads to the map
        <div className="glass menu" role="group" aria-label="Options">
          <button type="button" onClick={() => go('camera', { replace: true })}><ReceiptIcon />Snap a receipt</button>
          {moreShops(state).length > 0 && (
            <button type="button" onClick={() => go('profile/shops', { replace: true })}><ShopIcon />More shops</button>
          )}
        </div>
      )}
      {open === 'shops' && <MoreShops onPick={bring} />}
      <p className="spoken" role="status">{news}</p>
    </Screen>
  );
}

/** Every visited shop that is not on the map. */
function MoreShops({ onPick }: { onPick(id: ShopId): void }) {
  // As it was when it opened, so that a picked shop does not leave a hole while the sheet closes
  const [shops] = useState(() => moreShops(getState()));
  const sheet = useRef<HTMLDivElement>(null);
  useEffect(() => sheet.current!.focus({ preventScroll: true }), []);
  return (
    <>
      <button type="button" className="cover dim" tabIndex={-1} aria-label="Close" onClick={() => back('profile')} />
      <div ref={sheet} className="more-shops" role="dialog" aria-modal="true" aria-label="More shops" tabIndex={-1}>
        <button type="button" className="close" aria-label="More shops. Close" onClick={() => back('profile')}>More shops<DownIcon /></button>
        <div className="grid">
          {shops.map(({ id, name, colour }) => (
            <button key={id} type="button" aria-label={`${name}. Put it back on the map`} onClick={() => onPick(id)}>
              <MapShop colour={colour} wall="#FFFFFF" />
              <span>{name}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

/** Makes a line that is too long smaller, down to two thirds. If that is not enough, it ends in "…". */
function useFit(text: string) {
  const line = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const el = line.current!;
    const fit = () => {
      el.style.setProperty('--fit', '1');
      // A little less than what fits, because these are whole pixels
      const share = (el.clientWidth - 1) / el.scrollWidth;
      if (el.scrollWidth > el.clientWidth) el.style.setProperty('--fit', String(Math.max(0.66, share)));
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    document.fonts.ready.then(fit);
    return () => watch.disconnect();
  }, [text]);
  return line;
}

/** Size of the map in design pixels, and how big one of those is on this phone. Null until it is measured, before anything is painted. */
function useMapSize() {
  const map = useRef<HTMLElement>(null);
  const [size, setSize] = useState<(Size & { unit: number }) | null>(null);
  useLayoutEffect(() => {
    const el = map.current!;
    const measure = () => {
      const unit = parseFloat(getComputedStyle(el).getPropertyValue('--u')) || 1;
      setSize({ w: el.clientWidth / unit, h: el.clientHeight / unit, unit });
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return [map, size] as const;
}

const sharesOf = (spots: Spots, size: Size): Spots =>
  Object.fromEntries(Object.entries(spots).map(([id, spot]) => [id, toShare(spot, size)]));

/** Keeps every shop where it is drawn, so that moving one never moves another. */
const keepPlaces = (s: State, size: Size) => setPlaces(s, sharesOf(spotsFor(s.map, s.places, size), size));

const at = ({ x, y }: Place) => ({ '--x': x.toFixed(2), '--y': y.toFixed(2) }) as CSSProperties;

interface MapProps {
  map: RefObject<HTMLElement | null>;
  size: (Size & { unit: number }) | null;
  covered: boolean;
  landed: ShopId | null;
  setLanded(id: ShopId | null): void;
  setNews(text: string): void;
  plus: RefObject<HTMLButtonElement | null>;
}

function ShopMap({ map, size, ...props }: MapProps) {
  return (
    <section ref={map} className="map" aria-labelledby="shops-title" inert={props.covered}>
      {size && <Shops size={size} {...props} />}
      <h2 id="shops-title">Shops I visited</h2>
    </section>
  );
}

function Shops({ size, landed, setLanded, setNews, plus }: Omit<MapProps, 'map' | 'size' | 'covered'> & { size: Size & { unit: number } }) {
  const state = useApp();
  const drag = useDrag();
  const [held, setHeld] = useState<{ id: ShopId; place: Place } | null>(null);
  const [greeted, setGreeted] = useState(false);

  // With reduced motion a new shop is simply there
  const { arrived } = state;
  const waiting = (id: ShopId) => !calm() && arrived.includes(id);
  useEffect(() => {
    if (!arrived.length) return;
    const timer = setTimeout(() => {
      update(s => seenArrivals(keepPlaces(s, size)));
      setLanded(arrived.at(-1)!);
      setNews(`${arrived.map(id => shop(id).name).join(' and ')} is on the map`);
    }, calm() ? 0 : ARRIVE);
    return () => clearTimeout(timer);
  }, [arrived, size]);

  const placed = spotsFor(state.map, state.places, size);
  const spots: Spots = {};
  for (const id of state.map) if (!waiting(id)) spots[id] = held?.id === id ? held.place : placed[id]!;
  const path = useGlide(road(spots, state.places, size), 280, held !== null);

  const others = (id: ShopId) => state.map.filter(other => other !== id).map(other => placed[other]!);

  const tapShop = (id: ShopId) => {
    setGreeted(true);
    setLanded(null);
    update(s => takeOff(keepPlaces(s, size), id));
    setNews(`${shop(id).name} is off the map. It is under More shops`);
    plus.current?.focus({ preventScroll: true });
  };

  const dropShop = (id: ShopId, place: Place) => {
    update(s => setPlaces(keepPlaces(s, size), { [id]: toShare(place, size) }));
    setLanded(id);
  };

  const grab = (id: ShopId) => (e: Press<HTMLElement>) => {
    const from = placed[id]!;
    let place = from;
    drag.start(e, {
      onMove(dx, dy) {
        place = inside({ x: from.x + dx / size.unit, y: from.y + dy / size.unit }, size);
        setGreeted(true);
        setLanded(null);
        setHeld({ id, place });
      },
      onTap: () => tapShop(id),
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
        <g fill="#7CCB9B" transform={`translate(${size.w - 52} ${size.h * 0.9 - 71})`}>
          <circle r="20" />
          <circle cx="-22" cy="12" r="14" />
          <circle cx="18" cy="16" r="12" />
        </g>
      </svg>
      <p id="shop-help" hidden>Press to take the shop off the map. Arrow keys move it.</p>
      {SHOPS.map(({ id, name, colour }, i) => {
        // A shop that is not on the map waits out of sight in the plus button. It shrinks into it, and comes out of it again.
        const spot = spots[id];
        const isHeld = held?.id === id;
        const mood = !spot ? 'away' : isHeld ? 'held' : landed === id ? 'landed' : greeted || landed ? '' : 'hello';
        return (
          <button
            key={id} type="button" className={`shop ${mood}`} aria-describedby="shop-help"
            style={{ ...at(spot ?? plusSpot(size)), '--wait': `${0.3 + i * 0.12}s` } as CSSProperties}
            onPointerDown={spot && grab(id)} onClick={() => spot && !drag.isEcho() && tapShop(id)} onKeyDown={spot && pressKey(id)}
          >
            <MapShop colour={colour} held={isHeld} />
            <span>{name}</span>
          </button>
        );
      })}
      {!state.receipts.length && (
        <button type="button" className="shop first" style={at(fromShare(SLOTS[0], size))} aria-label="Your first shop will stand here. Snap a receipt" onClick={() => go('camera')}>
          <ShopOutline />
          <b>+?</b>
        </button>
      )}
    </>
  );
}
