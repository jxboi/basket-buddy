import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as Press } from 'react';
import { Dog } from '../art/Dog';
import { JarIcon } from '../art/Icons';
import { MapShop } from '../art/Shops';
import { SHOPS, shop, type ShopId } from '../data';
import { useDrag } from '../drag';
import { beside, dogFromShare, dogInside, dogToShare, inside, nudge, road, roadPath, settle, shopUnder, spotsFor, toShare, type Size } from '../map';
import { calm, hop, useGlide } from '../motion';
import { go } from '../router';
import { moveDog, moveShop, toggle, totalCoins, update, useApp, visit, type Place } from '../store';
import { BackArrow, Screen } from './Screen';

const TROT = 720;
const STEPS: Record<string, [number, number]> = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] };

export function Profile() {
  const state = useApp();
  const coins = totalCoins(state);
  return (
    <Screen name="profile" label="Your profile">
      <header>
        <BackArrow home="" />
        <h1>{state.name ? `Hi, ${state.name}!` : 'Hi there!'}</h1>
        <button type="button" className="coin-line" aria-label={`${coins} coins. Open the coin jar`} onClick={() => go('jar')}>
          <JarIcon empty={!coins} />
          {coins} coins
        </button>
      </header>
      <ShopMap />
    </Screen>
  );
}

/** Size of the map in design pixels, and how big one of those is on this phone. */
function useMapSize() {
  const map = useRef<HTMLElement>(null);
  const [size, setSize] = useState<Size & { unit: number }>({ w: 390, h: 618, unit: 1 });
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

const at = ({ x, y }: Place) => ({ '--x': x.toFixed(2), '--y': y.toFixed(2) }) as CSSProperties;

function ShopMap() {
  const state = useApp();
  const [map, size] = useMapSize();
  const drag = useDrag();
  const [held, setHeld] = useState<{ what: ShopId | 'dog'; place: Place } | null>(null);
  /** The shop the dog is trotting to. It wakes when he gets there. */
  const [target, setTarget] = useState<ShopId | null>(null);
  const [landed, setLanded] = useState<ShopId | null>(null);
  const [greeted, setGreeted] = useState(false);
  const dogArt = useRef<HTMLSpanElement>(null);
  const [news, setNews] = useState('');

  const spots = spotsFor(state.places, size);
  if (held && held.what !== 'dog') spots[held.what] = held.place;
  const others = (id: ShopId) => SHOPS.filter(s => s.id !== id).map(s => spots[s.id]);

  const near = target ?? state.dog;
  const dog = held?.what === 'dog' ? held.place : typeof near === 'string' ? beside(near, spots, size) : dogFromShare(near, size);
  const dogCarried = held?.what === 'dog' || (held !== null && held.what === near);

  const path = useGlide(road(spots, state.awake, size), 280, held !== null);

  const arrive = (id: ShopId) => {
    update(s => visit(s, id));
    setTarget(null);
    setLanded(id);
    setNews(`${shop(id).name} is awake`);
  };
  // Leaving the page while he is on his way still wakes the shop
  const onTheWay = useRef(target);
  onTheWay.current = target;
  useEffect(() => {
    if (!target) return;
    const timer = setTimeout(() => arrive(target), calm() ? 0 : TROT);
    return () => clearTimeout(timer);
  }, [target]);
  useEffect(() => () => {
    if (onTheWay.current) update(s => visit(s, onTheWay.current!));
  }, []);

  const tapShop = (id: ShopId) => {
    setGreeted(true);
    if (target || state.dog !== id) return setTarget(id);
    update(s => toggle(s, id));
    setLanded(id);
    setNews(`${shop(id).name} is ${state.awake[id] ? 'asleep' : 'awake'}`);
  };

  const dropShop = (id: ShopId, place: Place) => {
    update(s => moveShop(s, id, toShare(place, size)));
    setLanded(id);
  };

  const click = (answer: () => void) => () => !drag.isEcho() && answer();
  const poke = () => hop(dogArt.current);

  const grabShop = (id: ShopId) => (e: Press<HTMLElement>) => {
    const from = spots[id];
    let place = from;
    drag.start(e, {
      onMove(dx, dy) {
        place = inside({ x: from.x + dx / size.unit, y: from.y + dy / size.unit }, size);
        setGreeted(true);
        setLanded(null);
        setHeld({ what: id, place });
      },
      onTap: () => tapShop(id),
      onEnd(tap) {
        setHeld(null);
        if (!tap) dropShop(id, settle(place, others(id), size) ?? from);
      },
    });
  };

  const grabDog = (e: Press<HTMLElement>) => {
    const from = dog;
    let place = from;
    drag.start(e, {
      onMove(dx, dy) {
        place = dogInside({ x: from.x + dx / size.unit, y: from.y + dy / size.unit }, size);
        setHeld({ what: 'dog', place });
      },
      onTap: poke,
      onEnd(tap) {
        setHeld(null);
        if (tap) return;
        setGreeted(true);
        const id = shopUnder(place, spots);
        setTarget(id);
        // He trots on from where he was dropped, or stays there
        update(s => moveDog(s, dogToShare(place, size)));
      },
    });
  };

  const pressKey = (id: ShopId) => (e: KeyboardEvent) => {
    const step = STEPS[e.key];
    if (!step) return;
    e.preventDefault();
    setGreeted(true);
    dropShop(id, nudge(spots[id], ...step, others(id), size));
  };

  return (
    <section ref={map} className="map" aria-labelledby="shops-title">
      <svg className="ground" aria-hidden="true" viewBox={`0 0 ${size.w} ${size.h}`} fill="none">
        <path className="road" d={roadPath(path)} stroke="#F6E2B0" strokeWidth="38" strokeLinejoin="round" />
        <g fill="#7CCB9B" transform={`translate(${size.w - 52} ${370 + size.h * 0.168})`}>
          <circle r="20" />
          <circle cx="-22" cy="12" r="14" />
          <circle cx="18" cy="16" r="12" />
        </g>
      </svg>
      <h2 id="shops-title">Shops I go to</h2>
      <p id="shop-help" hidden>Press to send the dog here. He wakes a sleeping shop. Press again to put it to sleep. Arrow keys move the shop.</p>
      {SHOPS.map(({ id, name, colour }, i) => {
        const isHeld = held?.what === id;
        const mood = isHeld ? 'held' : landed === id ? 'landed' : greeted ? '' : 'hello';
        return (
          <button
            key={id} type="button" className={`shop ${mood}`} style={{ ...at(spots[id]), '--wait': `${0.3 + i * 0.12}s` } as CSSProperties}
            aria-pressed={state.awake[id]} aria-describedby="shop-help"
            onPointerDown={grabShop(id)} onClick={click(() => tapShop(id))} onKeyDown={pressKey(id)}
          >
            <MapShop colour={colour} awake={state.awake[id]} held={isHeld} />
            <span>{name}</span>
          </button>
        );
      })}
      <button
        type="button" className={`dog ${dogCarried ? 'carried' : target ? 'walking' : ''}`} style={at(dog)}
        aria-label="Your dog. Drag him to a shop, or press a shop to send him there"
        onPointerDown={grabDog} onClick={click(poke)}
      >
        <span ref={dogArt} className="trot"><Dog ring /></span>
      </button>
      <p className="spoken" role="status">{news}</p>
    </section>
  );
}
