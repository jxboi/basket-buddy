import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as Press } from 'react';
import { Animal } from '../art/Animal';
import { GameIcon } from '../art/Game';
import { Jar } from './Jar';
import { GAMES, isGame, priceOfPrize, PRIZE_IDS, type PrizeId } from '../data';
import { useDrag } from '../drag';
import { calm, hop } from '../motion';
import { go, isAt, returnTo } from '../router';
import { chooseAnimal, hasAnimal, hasGame, totalCoins, unlock, unlockGame, update, useApp, type State } from '../store';
import { OpenedReceipt } from './OpenedReceipt';
import { BackArrow, Screen } from './Screen';

const EDGE = 22;
const SLIP = 78;

/** The height of the washing line, in design pixels. */
const sag = (x: number) => 25 - 7 * Math.cos(((x - 10) / 200) * Math.PI);

/** About 100 between receipts, adjusted so that the right edge always cuts one off. */
const spacing = (width: number) => {
  const room = width - EDGE - 68;
  return room / Math.round(room / 100);
};

const prizeName = (id: PrizeId) => (isGame(id) ? GAMES[id].name : id[0]!.toUpperCase() + id.slice(1));
const hasPrize = (state: State, id: PrizeId) => (isGame(id) ? hasGame(state, id) : hasAnimal(state, id));
const Picture = ({ id }: { id: PrizeId }) => (isGame(id) ? <GameIcon id={id} /> : <Animal id={id} still />);

/** Old receipt links still open the saved result over the jar. */
export function CoinJar({ opened, asking = false, reward }: { opened?: string; asking?: boolean; reward?: PrizeId }) {
  const state = useApp();
  const total = totalCoins(state);
  const open = state.receipts.find(r => r.id === opened);
  const previous = useRef(reward);
  const worn = useRef(state.animal);
  const page = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const closed = previous.current;
    previous.current = reward;
    if (reward || !closed) return;
    const trigger = page.current?.querySelector<HTMLElement>(`[data-reward="${closed}"]`);
    // Some browsers restore the dialog's previous focus after removing it from the top layer.
    const restore = () => trigger?.focus({ preventScroll: true });
    restore();
    const frame = requestAnimationFrame(() => {
      if (document.activeElement === document.body || document.activeElement?.matches('main.jar')) restore();
    });
    return () => cancelAnimationFrame(frame);
  }, [reward]);

  useEffect(() => {
    if (worn.current === state.animal) return;
    worn.current = state.animal;
    const portrait = page.current?.querySelector(`[data-reward="${state.animal}"] .reward-animal`);
    if (portrait) hop(portrait, 8);
  }, [state.animal]);

  return (
    <div ref={page}>
      <Screen name="jar floor" label="Coin jar" covered={open !== undefined}>
        <BackArrow home="" />
        <h1 className="count" aria-live="polite">{total} {total === 1 ? 'coin' : 'coins'}</h1>
        <WashingLine />
        <Jar key={total} total={total} />
      </Screen>
      {reward && <Reward key={reward} id={reward} />}
      {open && <OpenedReceipt key={open.id} receipt={open} at={`receipt/${open.id}`} home="jar" asking={asking} />}
    </div>
  );
}

function Reward({ id }: { id: PrizeId }) {
  const state = useApp();
  const dialog = useRef<HTMLDialogElement>(null);
  const dismiss = useRef<HTMLButtonElement>(null);
  const openedAt = useRef(performance.now());
  const price = priceOfPrize(id);
  // Only a game: an animal is in use as soon as it is unlocked, and this closes
  const mine = hasPrize(state, id);
  const missing = mine ? 0 : price - totalCoins(state);
  const close = (change?: () => void) => {
    dialog.current?.close();
    returnTo('jar', change);
  };

  const press = (detail: number) => {
    if (!isAt(`jar/reward/${id}`) || (detail && performance.now() - openedAt.current < 500)) return;
    if (!isGame(id)) return close(() => update(s => unlock(s, id)));
    if (mine) {
      dialog.current?.close();
      return go(`game/${id}`, { replace: true });
    }
    // The second half of a double tap would start the game before the coins are seen to go
    openedAt.current = performance.now();
    update(s => unlockGame(s, id));
  };

  useLayoutEffect(() => {
    const box = dialog.current;
    box?.showModal();
    dismiss.current?.focus();
    return () => box?.close();
  }, []);

  return (
    <dialog ref={dialog} className="reward-dialog" aria-label={prizeName(id)} onCancel={event => {
      event.preventDefault();
      close();
    }} onClick={event => {
      if (event.target === event.currentTarget) close();
    }}>
      <div className="reward-confirm">
        <Picture id={id} />
        <h2>{prizeName(id)}</h2>
        {missing > 0 ? <p>{missing} more {missing === 1 ? 'coin' : 'coins'} to go</p> :
          <button type="button" className="reward-unlock" onClick={event => press(event.detail)}>{mine ? 'Play' : `Unlock for ${price} coins`}</button>}
        <button type="button" ref={dismiss} onClick={() => close()}>{missing > 0 ? 'Got it' : mine ? 'Later' : 'Maybe later'}</button>
      </div>
    </dialog>
  );
}

/** How far the line was swiped, so that it stands there on the way back from a game. */
let swiped = 0;

function WashingLine() {
  const state = useApp();
  const balance = totalCoins(state);
  const line = useRef<HTMLDivElement>(null);
  const drag = useDrag();
  const [width, setWidth] = useState(390);
  const unit = useRef(1);
  useLayoutEffect(() => {
    const el = line.current!;
    const measure = () => {
      unit.current = parseFloat(getComputedStyle(el).getPropertyValue('--u')) || 1;
      setWidth(el.clientWidth / unit.current);
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  useLayoutEffect(() => void (line.current!.scrollLeft = swiped), [width]);

  const gap = spacing(width);
  const long = Math.max(width, EDGE * 2 + (PRIZE_IDS.length - 1) * gap + SLIP);
  const place = (i: number) => {
    const x = EDGE + i * gap;
    return { '--x': x, '--y': (sag(x + SLIP / 2) - 9).toFixed(1) };
  };
  const rope = Array.from({ length: Math.ceil(long / 10) + 3 }, (_, i) => `${i * 10 - 10} ${sag(i * 10 - 10).toFixed(1)}`);

  // Fingers swipe the line by themselves. This lets a mouse pull it too.
  const glide = useRef(0);
  useEffect(() => () => cancelAnimationFrame(glide.current), []);
  const pull = (e: Press<HTMLElement>) => {
    cancelAnimationFrame(glide.current);
    if (e.pointerType !== 'mouse') return;
    const el = e.currentTarget;
    const from = el.scrollLeft;
    let last = 0;
    let speed = 0;
    drag.start(e, {
      onMove(dx) {
        speed = dx - last;
        last = dx;
        el.scrollLeft = from - dx;
      },
      onEnd() {
        if (calm()) return;
        const roll = () => {
          if (Math.abs(speed) < 0.5) return;
          el.scrollLeft -= speed;
          speed *= 0.93;
          glide.current = requestAnimationFrame(roll);
        };
        roll();
      },
    });
  };

  // Right after a shake Chrome sends no click for a tap, so a finger does not wait for one. A swipe is cancelled and never a tap.
  const finger = useDrag(15);
  const press = (id: PrizeId) => (e: Press<HTMLElement>) => {
    const slip = e.currentTarget;
    if (e.pointerType !== 'mouse') finger.start(e, { onMove() {}, onEnd() {}, onTap: () => tap(id, slip) });
  };

  const tap = (id: PrizeId, slip: HTMLElement) => {
    // Only the first of two quick taps opens a reward
    if (!isAt('jar')) return;
    cancelAnimationFrame(glide.current);
    // One that is half hidden is whole on the way back
    const el = line.current!;
    const edge = EDGE * unit.current;
    const left = slip.offsetLeft;
    const right = left + slip.offsetWidth;
    if (left < el.scrollLeft + edge / 2) el.scrollLeft = left - edge;
    else if (right > el.scrollLeft + el.clientWidth - edge / 2) el.scrollLeft = right + edge - el.clientWidth;
    if (!hasPrize(state, id)) go(`jar/reward/${id}`);
    else if (isGame(id)) go(`game/${id}`);
    else update(s => chooseAnimal(s, id));
  };

  return (
    <div ref={line} className="line" role="group" aria-label="Animals and games" onPointerDown={pull} onScroll={e => void (swiped = e.currentTarget.scrollLeft)}>
      <div style={{ width: `calc(${long} * var(--u))` }}>
        <svg className="rope" aria-hidden="true" viewBox={`0 0 ${long} 60`} fill="none">
          <path d={`M${rope.join('L')}`} stroke="#4A1030" strokeWidth="3" strokeLinecap="round" />
        </svg>
        {PRIZE_IDS.map((id, i) => {
          const active = state.animal === id;
          const game = isGame(id);
          const owned = hasPrize(state, id);
          const unaffordable = !owned && balance < priceOfPrize(id);
          const label = active ? 'In use' : owned ? (game ? 'Play' : 'Use') : `${priceOfPrize(id)} coins`;
          const status = active ? label : owned ? `${label}, owned` : `${label}, locked`;
          return (
            <button key={id} type="button" className="slip reward-slip" data-reward={id}
              onPointerDown={press(id)}
              onClick={event => {
                if (event.detail && (drag.isEcho() || finger.isEcho())) return;
                tap(id, event.currentTarget);
              }}
              aria-label={`${prizeName(id)}, ${status}${unaffordable ? ', not enough coins' : ''}`} aria-pressed={owned && !game ? active : undefined}
              aria-haspopup={owned ? undefined : 'dialog'}
              style={{ ...place(i), '--sway': `${[0, -1.3, -2.4, -0.6][i % 4]}s` } as CSSProperties}>
              <span className="paper">
                <svg aria-hidden="true" viewBox="0 0 78 116" fill="none">
                  <path d="M3 10H75V112L66 104L57 112L48 104L39 112L30 104L21 112L12 104L3 112Z" fill="#FFFFFF" />
                  <rect x="33" width="12" height="24" rx="4" fill="#F2455B" />
                </svg>
                <span className={unaffordable ? 'reward-animal unaffordable' : 'reward-animal'}><Picture id={id} /></span>
                <span className={owned ? 'reward-mark owned' : 'reward-mark is-locked'} aria-hidden="true">
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8"
                    strokeLinecap="round" strokeLinejoin="round">
                    {owned ? <path d="m3.5 8 3 3 6-6" /> :
                      <><rect x="3.5" y="7" width="9" height="7" rx="1.4" /><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" /></>}
                  </svg>
                </span>
                <span className="reward-label">{label}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
