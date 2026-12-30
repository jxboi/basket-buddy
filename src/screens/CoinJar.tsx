import { useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as Press } from 'react';
import { PickPhoto } from './PhotoPicker';
import { Jar } from './Jar';
import { shop } from '../data';
import { useDrag } from '../drag';
import { calm } from '../motion';
import { go, isAt } from '../router';
import { shortDate, totalCoins, useApp } from '../store';
import { OpenedReceipt } from './OpenedReceipt';
import { BackArrow, Screen } from './Screen';
import { PaperName } from './ShopName';

const EDGE = 22;
const SLIP = 78;

/** The height of the washing line, in design pixels. */
const sag = (x: number) => 25 - 7 * Math.cos(((x - 10) / 200) * Math.PI);

/** About 100 between receipts, adjusted so that the right edge always cuts one off. */
const spacing = (width: number) => {
  const room = width - EDGE - 68;
  return room / Math.round(room / 100);
};

/** `opened` is the id of the receipt that lies open on top. The jar stays as it is underneath. */
export function CoinJar({ opened }: { opened?: string }) {
  const state = useApp();
  const total = totalCoins(state);

  // Back from a receipt, the keyboard goes on from where it was
  const page = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(opened);
  useEffect(() => {
    if (wasOpen.current && !opened) page.current!.querySelector<HTMLElement>(`[data-receipt="${CSS.escape(wasOpen.current)}"]`)?.focus();
    wasOpen.current = opened;
  }, [opened]);
  const open = state.receipts.find(r => r.id === opened);

  return (
    <div ref={page}>
      <Screen name="jar floor" label="Coin jar" covered={open !== undefined}>
        <BackArrow home="" />
        <h1 className="count">{total} coins</h1>
        <WashingLine />
        <Jar key={total} total={total} />
      </Screen>
      {open && <OpenedReceipt key={open.id} receipt={open} home="jar" />}
    </div>
  );
}

function WashingLine() {
  const pick = useContext(PickPhoto);
  const { receipts } = useApp();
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

  const gap = spacing(width);
  const long = Math.max(width, EDGE + receipts.length * gap);
  // A peg for every place in view. The ones with no receipt yet stay bare.
  const pegs = Array.from({ length: Math.ceil((width - EDGE) / gap) }, (_, i) => i).slice(receipts.length);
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
  const press = (id: string) => (e: Press<HTMLElement>) => {
    const slip = e.currentTarget;
    if (e.pointerType !== 'mouse') finger.start(e, { onMove() {}, onEnd() {}, onTap: () => tap(id, slip) });
  };

  const tap = (id: string, slip: HTMLElement) => {
    // Only the first of two quick taps opens its receipt
    if (!isAt('jar')) return;
    cancelAnimationFrame(glide.current);
    // One that is half hidden is whole on the way back
    const el = line.current!;
    const edge = EDGE * unit.current;
    const left = slip.offsetLeft;
    const right = left + slip.offsetWidth;
    if (left < el.scrollLeft + edge / 2) el.scrollLeft = left - edge;
    else if (right > el.scrollLeft + el.clientWidth - edge / 2) el.scrollLeft = right + edge - el.clientWidth;
    go(`receipt/${id}`);
  };

  return (
    <div ref={line} className="line" role="group" aria-label="Your receipts, newest first" onPointerDown={pull}>
      <div style={{ width: `calc(${long} * var(--u))` }}>
        <svg className="rope" aria-hidden="true" viewBox={`0 0 ${long} 60`} fill="none">
          <path d={`M${rope.join('L')}`} stroke="#4A1030" strokeWidth="3" strokeLinecap="round" />
        </svg>
        {receipts.map((r, i) => (
          <button
            key={r.id} type="button" className="slip" data-receipt={r.id} onPointerDown={press(r.id)} onClick={e => drag.isEcho() || finger.isEcho() || tap(r.id, e.currentTarget)} aria-label={`${shop(r.shop).name}, ${shortDate(r.date)}, ${r.coins} coins`}
            style={{ ...place(i), '--sway': `${[0, -1.3, -2.4, -0.6][i % 4]}s` } as CSSProperties}
          >
            <span className="paper">
              <svg aria-hidden="true" viewBox="0 0 78 116" fill="none">
                <path d="M3 10H75V112L66 104L57 112L48 104L39 112L30 104L21 112L12 104L3 112Z" fill="#FFFFFF" />
                <rect x="33" width="12" height="24" rx="4" fill="#F2455B" />
              </svg>
              <PaperName id={r.shop} />
              <b>+{r.coins}</b>
            </span>
          </button>
        ))}
        {pegs.map(i => (
          <svg key={`peg ${i}`} className="slip bare" aria-hidden="true" viewBox="0 0 78 116" style={place(i) as CSSProperties}>
            <rect x="33" width="12" height="24" rx="4" fill="#F2455B" />
          </svg>
        ))}
        {!receipts.length && (
          <button type="button" className="slip first" aria-label="Your first receipt will hang here. Snap it" style={place(0) as CSSProperties} onClick={pick}>
            <svg aria-hidden="true" viewBox="0 0 78 116" fill="none">
              {/* The dashes are as long as half a tooth, so there is one round every corner */}
              <path d="M3 112V10H28M75 112V10H50M3 112L12 104L21 112L30 104L39 112L48 104L57 112L66 104L75 112" stroke="#4A1030" strokeWidth="3" strokeDasharray="6.02" strokeDashoffset="3.01" strokeLinejoin="round" />
            </svg>
            <b>+?</b>
          </button>
        )}
      </div>
    </div>
  );
}
