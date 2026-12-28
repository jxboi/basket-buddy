import { useLayoutEffect, useRef, useState } from 'react';
import { titleFor } from '../data';
import { calm } from '../motion';
import { oneLine, useLetters, widthOf } from '../names';
import { amount, money, type Other, type Result } from '../savings';

// In design pixels, as in the mock-ups
const TALL = 478;
const PAPER = 420;
/** Where the items start on the paper. */
const HEAD = 130;
/** What is free under the last item when all of them fit, and the room for the arrow when they do not. */
const FREE = 20;
const FOLD = 48;
/** The least an item can do with. */
const LEAST = 44;
const WIDE = 290;
const GAP = 12;
/** The least air between the words above and the open receipt, for each pixel of their letters. */
const AIR = 0.2;
const TURN = 420;

/** Whether paper that reaches up to `top` comes too near the words above it. */
function reaches(top: number, page: Element) {
  const text = document.createRange();
  return [...page.querySelectorAll('.praise, .adds')].some(words => {
    text.selectNodeContents(words);
    const { bottom, height } = text.getBoundingClientRect();
    return height > 0 && top < bottom + AIR * parseFloat(getComputedStyle(words).fontSize);
  });
}

interface Sizes {
  /** All items fit, so there is nothing to open. */
  fits: boolean;
  /** How tall the paper is when it is open. */
  paper: number;
  /** How tall an item is, folded and open. */
  rows: [number, number];
  /** The items that show on the folded receipt, also the one that is cut in half. */
  showing: number;
  /** Open, there are still too many, so they scroll. */
  long: boolean;
  /** The open receipt reaches the words above it. */
  covers: boolean;
}

/** With too many items half of one stands at the edge, so that it says there is more. */
const cutInHalf = (room: number, least: number) => {
  const whole = Math.max(1, Math.round(room / least - 0.5));
  return { whole, row: room / (whole + 0.5) };
};

/** How the items fit on the paper: a few spread out, and many have to be opened. Nothing is known before the first look at the page. */
function useSizes(count: number) {
  const figure = useRef<HTMLDivElement>(null);
  const [sizes, setSizes] = useState<Sizes | null>(null);
  useLayoutEffect(() => {
    const el = figure.current!;
    const measure = () => {
      const style = getComputedStyle(el);
      const [u, growth] = ['--u', '--growth'].map(name => parseFloat(style.getPropertyValue(name))) as [number, number];
      // On a small phone the figure is smaller than the rest of the page, but its items stay readable
      const s = el.clientHeight / TALL;
      const least = LEAST * u;
      const free = (PAPER - HEAD - FREE) * s;
      if (count * least <= free + 0.5) return setSizes({ fits: true, paper: PAPER * s, rows: [free / count, free / count], showing: count, long: false, covers: false });
      const folded = cutInHalf((PAPER - HEAD - FOLD) * s, least);
      const most = (PAPER - HEAD - FOLD) * s + growth;
      const long = count * least > most + 0.5;
      const open = long ? cutInHalf(most, least).row : least;
      const paper = (HEAD + FOLD) * s + (long ? most : count * least);
      const top = el.getBoundingClientRect().top + PAPER * s - paper;
      setSizes({ fits: false, paper, rows: [folded.row, open], showing: folded.whole + 1, long, covers: reaches(top, el.parentElement!) });
    };
    measure();
    const watch = new ResizeObserver(measure);
    // On a taller page it can stand elsewhere and be as large as before
    watch.observe(el);
    watch.observe(el.parentElement!);
    return () => watch.disconnect();
  }, [count]);
  return [figure, sizes] as const;
}

function Item({ item }: { item: Other }) {
  useLetters();
  const price = amount(item.paid);
  // A real one as the shop wrote it, a sample with its full name
  const title = titleFor(item.printed ? { ...item, name: item.printed } : item);
  const room = WIDE - GAP - widthOf(18, 500)(price);
  // A little smaller before anything is left out
  const letters = Math.max(16, Math.min(18, Math.floor((180 * room) / widthOf(18, 500)(title)) / 10));
  const fits = oneLine(title, room, widthOf(letters, 500));
  const size = { fontSize: `calc(${letters} * var(--u))` };
  return <>{fits === title ? <span style={size}>{title}</span> : <><span style={size} aria-hidden="true">{fits}</span><span className="spoken">{title}</span></>} <span>{price}</span></>;
}

/** Stands where nothing was cheaper, and shows what was bought. When that does not fit, a tap opens it upwards, and another one folds it. */
export function HappyReceipt({ result }: { result: Result }) {
  useLetters();
  const { paid, items, rest, cut, foreign } = result;
  const bought: Other[] = [...items, ...rest];
  const [figure, sizes] = useSizes(bought.length);
  const [wide, setWide] = useState(false);
  const more = sizes !== null && !sizes.fits;
  const open = wide && more;
  const list = useRef<HTMLUListElement>(null);
  const frame = useRef(0);
  const turn = () => {
    setWide(!open);
    cancelAnimationFrame(frame.current);
    if (!open) return;
    // Back to the first item while it folds
    const from = list.current!.scrollTop;
    const start = performance.now();
    const step = (now: number) => {
      const t = calm() ? 1 : Math.min(1, Math.max(0, now - start) / TURN);
      if (list.current) list.current.scrollTop = from * (1 - t) ** 3;
      if (t < 1) frame.current = requestAnimationFrame(step);
    };
    step(start);
  };
  const sum = money(paid, foreign);
  const size = Math.min(38, (38 * WIDE) / widthOf(38, 700)(sum));
  return (
    <div ref={figure} className={`happy${more ? ' more' : ''}${open ? ' open' : ''}${open && sizes.covers ? ' covers' : ''}`}>
      <svg className="legs" aria-hidden="true" viewBox="0 0 390 90" fill="none">
        <ellipse cx="195" cy="62" rx="58" ry="7" fill="#4A1030" opacity=".15" />
        <path d="M174 0V46M218 0V46" stroke="#4A1030" strokeWidth="10" />
        <path d="M164 60Q164 46 176 46Q192 48 192 60ZM208 60Q208 46 220 46Q236 48 236 60Z" fill="#F2455B" />
      </svg>
      {/* The button is for the keyboard and for screen readers. Its click comes here too. */}
      <div className="bill" style={open ? { height: sizes.paper } : undefined} onClick={more ? turn : undefined}>
        <p>{cut ? 'At least' : 'You paid'} <b style={{ fontSize: `calc(${size.toFixed(2)} * var(--s))` }}>{sum}</b></p>
        <i className="rule" />
        <ul ref={list} className={open && sizes.long ? 'long' : undefined} aria-label="What you bought" tabIndex={open && sizes.long ? 0 : undefined}>
          {sizes && bought.map((item, i) => (
            <li key={`${item.id} ${i}`} aria-hidden={(!open && i >= sizes.showing) || undefined} style={{ height: sizes.rows[open ? 1 : 0] }}><Item item={item} /></li>
          ))}
        </ul>
        {more && (
          <button type="button" className="unfold" aria-expanded={open} aria-label={open ? 'Show fewer items' : 'Show all items'}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="#4A1030" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 9l7 7 7-7" /></svg>
          </button>
        )}
        <i className="edge" />
      </div>
    </div>
  );
}
