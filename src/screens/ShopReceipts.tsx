import { useEffect, useRef, type CSSProperties, type PointerEvent as Press } from 'react';
import { MapShop } from '../art/Shops';
import type { ShopId } from '../data';
import { useDrag } from '../drag';
import { hop } from '../motion';
import { useLetters, widthOf } from '../names';
import { go, isAt } from '../router';
import { dollars, itemCount, readableCount } from '../savings';
import { useSize } from '../size';
import { receiptsFrom, seenShop, shopRoute, shortDate, useApp, type Earned } from '../store';
import { BackArrow, Screen } from './Screen';
import { PlaceName } from './ShopName';

// In design pixels, as in the mock-up
const PAPER = 142;
const PITCH = 198;
/** From the top of the lines to the first paper. */
const TOP = 18;
/** The least from the end of one paper to the start of the next one under it, with the teeth, the line and the peg. */
const GAP = 25;
const ACROSS = 3;
/** The line hangs lower in the middle. */
const SAG = 6;
/** Under the last paper, with its teeth. */
const END = 18;
/** As high as on the map, so that the roof stays under the papers. In units of the drawing, which is larger here. */
const HOP = 5;
/** More than two lines scroll. */
const STILL = 2 * ACROSS;
const AMOUNT = 23;

/** How tall a paper is, and how far apart the lines are. When there is more below, half a paper shows at the edge. */
function linesIn(room: number, scrolls: boolean) {
  if (!scrolls) return { paper: PAPER, pitch: PITCH };
  const whole = Math.max(2, Math.floor((room - TOP - PAPER / 2) / (PAPER + GAP)));
  const paper = Math.min(PAPER, (room - TOP - whole * GAP) / (whole + 0.5));
  return { paper, pitch: (room - TOP - paper / 2) / whole };
}

/** Every receipt from one shop, on top of the map. `opened` is the id of the one that lies open over it. */
export function ShopReceipts({ id, opened }: { id: ShopId; opened?: string }) {
  const receipts = receiptsFrom(useApp(), id);
  const { name, colour } = seenShop(id);
  const [lines, size] = useSize<HTMLDivElement>();
  const scrolls = receipts.length > STILL;
  const { paper, pitch } = linesIn(size?.h ?? 0, scrolls);
  const rows = Math.ceil(receipts.length / ACROSS);
  const route = shopRoute(id);

  // Back from a receipt, the keyboard goes on from where it was, and the lines stay where they were
  const wasOpen = useRef(opened);
  useEffect(() => {
    const paper = wasOpen.current && !opened && lines.current!.querySelector<HTMLElement>(`[data-receipt="${CSS.escape(wasOpen.current)}"]`);
    if (paper) {
      paper.focus({ preventScroll: true });
      // After a reload they are at the top again
      const [view, box] = [lines.current!, paper].map(el => el.getBoundingClientRect()) as [DOMRect, DOMRect];
      if (box.top >= view.bottom || box.bottom <= view.top) paper.scrollIntoView({ block: 'center' });
    }
    wasOpen.current = opened;
  }, [opened]);

  // Right after a flick Chrome sends no click for a tap, so a finger does not wait for one. A swipe is cancelled and never a tap.
  const finger = useDrag(15);
  // Only the first of two quick taps opens its receipt
  const open = (r: Earned) => isAt(route) && go(shopRoute(id, r.id));
  const press = (r: Earned) => (e: Press<HTMLElement>) => {
    if (e.pointerType !== 'mouse') finger.start(e, { onMove() {}, onEnd() {}, onTap: () => open(r) });
  };

  return (
    <Screen name="shop-receipts" label={`${name} receipts`} covered={opened !== undefined}>
      <BackArrow home="profile" />
      <h1 className="title"><PlaceName id={id} on="title" /></h1>
      <div ref={lines} className={`lines${scrolls ? ' long' : ''}`} role="group" aria-label="Receipts, newest first">
        {size && (
          <div style={{ height: `calc(${TOP + SAG + (rows - 1) * pitch + paper + END} * var(--u))` }}>
            {Array.from({ length: rows }, (_, row) => (
              <svg key={row} className="rope" aria-hidden="true" viewBox="0 0 390 24" preserveAspectRatio="none" fill="none" style={{ top: `calc(${row * pitch} * var(--u))` }}>
                <path d="M-4 8Q195 28 394 8" stroke="#4A1030" strokeWidth="3" />
              </svg>
            ))}
            {receipts.map((r, i) => (
              <button
                key={r.id} type="button" className="hung" data-receipt={r.id} onPointerDown={press(r)} onClick={e => (e.detail > 0 && finger.isEcho()) || open(r)}
                aria-label={`${shortDate(r.date)}, ${r.result.cut ? itemCount(readableCount(r.result)) + ', ' : ''}${dollars(r.result.paid)}${r.result.cut ? ', End cut off' : ''}`}
                style={{
                  '--column': (i % ACROSS) - 1, '--sway': `${[0, -1.3, -2.4, -0.6][i % 4]}s`,
                  '--y': Math.floor(i / ACROSS) * pitch + TOP + (i % ACROSS === 1 ? SAG : 0), '--tall': paper,
                } as CSSProperties}
              >
                <Paper receipt={r} />
              </button>
            ))}
          </div>
        )}
      </div>
      {/* Only for fun, so there is nothing to press for the keyboard */}
      <div className="at-shop" onClick={e => hop(e.currentTarget.querySelector('.lift')!, HOP)}><MapShop colour={colour} label={name} /></div>
    </Screen>
  );
}

function Paper({ receipt: { date, result } }: { receipt: Earned }) {
  useLetters();
  const paid = dollars(result.paid);
  const letters = Math.min(AMOUNT, (AMOUNT * 90) / widthOf(AMOUNT, 700)(paid));
  return (
    <span className="hanging">
      <i className="peg" />
      <span>{shortDate(date)}</span>
      <span>
        {result.cut && <small>{itemCount(readableCount(result))}</small>}
        <b style={{ fontSize: `calc(${letters.toFixed(1)} * var(--u))` }}>{paid}</b>
        {result.cut && <small>End cut off</small>}
      </span>
      <svg aria-hidden="true" viewBox="0 0 102 9"><path d="M0 0H102V1L93.5 9L85 1L76.5 9L68 1L59.5 9L51 1L42.5 9L34 1L25.5 9L17 1L8.5 9L0 1Z" fill="#FFFFFF" /></svg>
    </span>
  );
}
