import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as Press } from 'react';
import { COIN, CoinPile, discsFor, FOOT, leapsFor, STILL } from '../coinPhysics';
import { shop } from '../data';
import { TAP, useDrag } from '../drag';
import { calm } from '../motion';
import { go, isAt } from '../router';
import { shortDate, totalCoins, useApp } from '../store';
import { OpenedReceipt } from './OpenedReceipt';
import { BackArrow, Screen } from './Screen';
import { PaperName, ShopDay } from './ShopName';

const EDGE = 22;
const SLIP = 78;
/** The coins leap first, and then the receipt opens. */
const LEAP = 1000;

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
  const [picked, setPicked] = useState<{ index: number; time: number } | null>(null);
  const receipt = picked && state.receipts[picked.index];
  const throwCoins = useRef<(count: number) => void>(() => {});

  useEffect(() => {
    if (!picked) return;
    const { id } = state.receipts[picked.index]!;
    const timer = setTimeout(() => {
      setPicked(null);
      if (isAt('jar')) go(`receipt/${id}`);
    }, LEAP);
    return () => clearTimeout(timer);
  }, [picked]);

  // Back from a receipt, the keyboard goes on from where it was
  const page = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(opened);
  useEffect(() => {
    if (wasOpen.current && !opened) page.current!.querySelector<HTMLElement>(`[data-receipt="${CSS.escape(wasOpen.current)}"]`)?.focus();
    wasOpen.current = opened;
  }, [opened]);
  const open = state.receipts.find(r => r.id === opened);

  const pick = (index: number) => {
    const { id, coins } = state.receipts[index]!;
    if (calm()) return go(`receipt/${id}`);
    setPicked({ index, time: performance.now() });
    throwCoins.current(leapsFor(coins));
  };

  return (
    <div ref={page}>
      <Screen name="jar floor" label="Coin jar" covered={open !== undefined}>
        <BackArrow home="" />
        <div className="count" aria-live="polite">
          <h1>{receipt ? `+${receipt.coins}` : total} coins</h1>
          <p>{receipt && <ShopDay id={receipt.shop} day={shortDate(receipt.date)} room={236} letters={18} weight={500} />}</p>
        </div>
        <WashingLine picked={picked} onPick={pick} />
        <Jar key={total} total={total} surprised={receipt !== null} throwRef={throwCoins} />
      </Screen>
      {open && <OpenedReceipt key={open.id} receipt={open} />}
    </div>
  );
}

function WashingLine({ picked, onPick }: { picked: { index: number; time: number } | null; onPick(index: number): void }) {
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
  const press = (index: number) => (e: Press<HTMLElement>) => {
    const slip = e.currentTarget;
    if (e.pointerType !== 'mouse') finger.start(e, { onMove() {}, onEnd() {}, onTap: () => tap(index, slip) });
  };

  const tap = (index: number, slip: HTMLElement) => {
    // Slide a receipt that is cut off fully into view
    const el = line.current!;
    const edge = EDGE * unit.current;
    const left = slip.offsetLeft;
    const right = left + slip.offsetWidth;
    const hidden = left < el.scrollLeft + edge / 2 || right > el.scrollLeft + el.clientWidth - edge / 2;
    if (hidden) {
      const to = left < el.scrollLeft + edge / 2 ? left - edge : right + edge - el.clientWidth;
      el.scrollTo({ left: to, behavior: calm() ? 'instant' : 'smooth' });
    }
    onPick(index);
  };

  return (
    <div ref={line} className="line" role="group" aria-label="Your receipts, newest first" onPointerDown={pull}>
      <div style={{ width: `calc(${long} * var(--u))` }}>
        <svg className="rope" aria-hidden="true" viewBox={`0 0 ${long} 60`} fill="none">
          <path d={`M${rope.join('L')}`} stroke="#4A1030" strokeWidth="3" strokeLinecap="round" />
        </svg>
        {receipts.map((r, i) => {
          const on = picked?.index === i;
          return (
            <button
              key={r.id} type="button" className="slip" data-receipt={r.id} onPointerDown={press(i)} onClick={e => drag.isEcho() || finger.isEcho() || tap(i, e.currentTarget)} aria-label={`${shop(r.shop).name}, ${shortDate(r.date)}, ${r.coins} coins`}
              style={{ ...place(i), '--sway': `${[0, -1.3, -2.4, -0.6][i % 4]}s` } as CSSProperties}
            >
              <span key={on ? picked.time : 'still'} className={on ? 'paper on' : 'paper'}>
                <svg aria-hidden="true" viewBox="0 0 78 116" fill="none">
                  <path d="M3 10H75V112L66 104L57 112L48 104L39 112L30 104L21 112L12 104L3 112Z" fill={on ? '#FFD34E' : '#FFFFFF'} />
                  <rect x="33" width="12" height="24" rx="4" fill="#F2455B" />
                </svg>
                <PaperName id={r.shop} />
                <b>+{r.coins}</b>
              </span>
            </button>
          );
        })}
        {pegs.map(i => (
          <svg key={`peg ${i}`} className="slip bare" aria-hidden="true" viewBox="0 0 78 116" style={place(i) as CSSProperties}>
            <rect x="33" width="12" height="24" rx="4" fill="#F2455B" />
          </svg>
        ))}
        {!receipts.length && (
          <button type="button" className="slip first" aria-label="Your first receipt will hang here. Snap it" style={place(0) as CSSProperties} onClick={() => go('camera')}>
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

interface JarProps {
  total: number;
  surprised: boolean;
  throwRef: React.RefObject<(count: number) => void>;
}

/** The most time between two pictures, in seconds, so that no coin jumps when the phone was busy. */
const LONGEST = 0.034;

/** Tap it, or hold it and shake it. The coins only follow. */
function Jar({ total, surprised, throwRef }: JarProps) {
  const pile = useMemo(() => new CoinPile(discsFor(total)), [total]);
  const jar = useRef<SVGSVGElement>(null);
  const layer = useRef<SVGGElement>(null);
  const run = useRef(() => {});
  const drag = useDrag();

  useLayoutEffect(() => {
    let frame = 0;
    let last = 0;
    let still = 0;
    const draw = () => {
      const { x, y, lean, hold } = pile.jar;
      const pose = `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${((lean * 180) / Math.PI).toFixed(2)} ${FOOT.x} ${FOOT.y})`;
      jar.current!.querySelectorAll('.pose').forEach(part => part.setAttribute('transform', pose));
      jar.current!.toggleAttribute('data-rocking', hold !== null || Math.abs(x) > 1.2);
      pile.discs.forEach((d, i) =>
        layer.current!.children[i]!.setAttribute('transform', `translate(${d.x.toFixed(1)} ${d.y.toFixed(1)}) rotate(${d.turn.toFixed(0)})`),
      );
    };
    const next = (time: number) => {
      still = pile.step(last ? Math.min(LONGEST, (time - last) / 1000) : 1 / 60) < STILL ? still + 1 : 0;
      last = time;
      draw();
      frame = still > 20 ? 0 : requestAnimationFrame(next);
    };
    run.current = () => {
      still = 0;
      if (frame) return;
      last = 0;
      frame = requestAnimationFrame(next);
    };
    draw();
    throwRef.current = count => {
      pile.leap(count);
      run.current();
    };
    return () => {
      cancelAnimationFrame(frame);
      run.current = () => {};
      throwRef.current = () => {};
    };
  }, [pile, throwRef]);

  const push = (way: 1 | -1) => {
    if (calm()) return;
    pile.push(way);
    run.current();
  };
  const grab = (e: Press<HTMLElement>) => {
    if (calm()) return;
    const box = e.currentTarget.getBoundingClientRect();
    const way = e.clientX < box.left + box.width / 2 ? 1 : -1;
    const unit = jar.current!.getBoundingClientRect().width / 264;
    drag.start(e, {
      onMove(dx, dy) {
        if (!pile.jar.hold && Math.hypot(dx, dy) < TAP) return;
        pile.hold(dx / unit, dy / unit);
        run.current();
      },
      onEnd() {
        pile.letGo();
        run.current();
      },
      onTap: () => push(way),
    });
  };

  return (
    <div className="big-jar">
      <svg ref={jar} className={surprised ? 'surprised' : undefined} role="img" aria-label={total ? `A jar with ${total} coins` : 'An empty jar'} viewBox="0 0 264 308" fill="none">
        <ellipse cx="132" cy="294" rx="105" ry="10" fill="#4A1030" opacity=".15" />
        <g className="pose">
          <g transform="scale(1.1)">
            <rect x="44" y="40" width="152" height="26" rx="13" fill="#D6E9F2" />
            <rect x="20" y="54" width="200" height="214" rx="54" fill="#FFFFFF" />
          </g>
        </g>
        <g ref={layer}>
          {pile.discs.map((_, i) => (
            <g key={i} className="disc">
              <circle r={COIN - 0.75} fill="#FFD34E" stroke="#F2B63B" strokeWidth="1.5" />
              <circle r="7.7" stroke="#F2B63B" strokeWidth="3" />
            </g>
          ))}
        </g>
        <g className="pose">
          <g transform="scale(1.1)" fill="#4A1030">
            <ellipse cx="90" cy="98" rx="8.5" ry="11.5" />
            <ellipse cx="150" cy="98" rx="8.5" ry="11.5" />
            <circle cx="92.5" cy="93.5" r="3.3" fill="#FFFFFF" />
            <circle cx="152.5" cy="93.5" r="3.3" fill="#FFFFFF" />
            <path className="smile" d="M107 111Q120 134 133 111Z" />
            <ellipse className="wow" cx="120" cy="117" rx="9" ry="10" />
          </g>
        </g>
      </svg>
      <button type="button" className="grab" aria-label="Shake the coin jar" onPointerDown={grab} onClick={() => drag.isEcho() || push(1)} />
    </div>
  );
}
