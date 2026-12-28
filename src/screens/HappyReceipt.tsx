import { useLayoutEffect, useRef, useState } from 'react';
import { titleFor } from '../data';
import { oneLine, useLetters, widthOf } from '../names';
import { amount, money, type Other, type Result } from '../savings';

// In design pixels, as in the mock-ups
const TALL = 478;
const PAPER = 430;
/** Where the items start on the open receipt, and what is free under the last one. */
const HEAD = 158;
const FREE = 24;
/** The least an item can do with. */
const LEAST = 44;
const WIDE = 290;
const GAP = 12;
/** The least air between the words above and the open receipt, for each pixel of their letters. */
const AIR = 0.2;

/** Whether paper that reaches up to `top` comes too near the words above it. */
function reaches(top: number, page: Element) {
  const text = document.createRange();
  return [...page.querySelectorAll('.praise, .adds')].some(words => {
    text.selectNodeContents(words);
    const { bottom, height } = text.getBoundingClientRect();
    return height > 0 && top < bottom + AIR * parseFloat(getComputedStyle(words).fontSize);
  });
}

/** How tall the open receipt and each item are, so that few items spread out and many scroll. */
function useSizes(count: number, open: boolean) {
  const figure = useRef<HTMLDivElement>(null);
  const [sizes, setSizes] = useState({ paper: 0, row: 0, long: false, covers: false });
  useLayoutEffect(() => {
    const el = figure.current!;
    const measure = () => {
      const style = getComputedStyle(el);
      const [u, growth] = ['--u', '--growth'].map(name => parseFloat(style.getPropertyValue(name))) as [number, number];
      // On a small phone the figure is smaller than the rest of the page, but its items stay readable
      const s = el.clientHeight / TALL;
      const least = LEAST * u;
      const most = PAPER * s + growth;
      const paper = Math.min(most, Math.max(PAPER * s, HEAD * s + count * least + FREE * s));
      const room = paper - HEAD * s;
      const long = count * least + FREE * s > room + 0.5;
      // With too many, half an item stands at the edge, so the cut one says there is more
      const row = long ? room / (Math.max(1, Math.floor(room / least - 0.5)) + 0.5) : (room - FREE * s) / count;
      const top = el.getBoundingClientRect().top + PAPER * s - paper;
      setSizes({ paper, row, long, covers: paper > PAPER * s && reaches(top, el.parentElement!) });
    };
    measure();
    const watch = new ResizeObserver(measure);
    // On a taller page it can stand elsewhere and be as large as before
    watch.observe(el);
    watch.observe(el.parentElement!);
    return () => watch.disconnect();
  }, [count, open]);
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

/** Stands proudly where nothing was cheaper. A tap opens it and shows what was bought, and another one folds it. */
export function HappyReceipt({ result }: { result: Result }) {
  useLetters();
  const { paid, items, rest, cut, foreign } = result;
  const bought: Other[] = [...items, ...rest];
  const [open, setOpen] = useState(false);
  const [figure, { paper, row, long, covers }] = useSizes(bought.length, open);
  const list = useRef<HTMLUListElement>(null);
  const turn = () => {
    if (!open) list.current!.scrollTop = 0;
    setOpen(!open);
  };
  const sum = money(paid, foreign);
  const size = Math.min(38, (38 * 134) / widthOf(38, 700)(sum));
  return (
    <div ref={figure} className={`happy${open ? ' open' : ''}${open && covers ? ' covers' : ''}`}>
      <svg className="legs" aria-hidden="true" viewBox="0 0 390 90" fill="none">
        <ellipse cx="195" cy="62" rx="58" ry="7" fill="#4A1030" opacity=".15" />
        <path d="M174 0V46M218 0V46" stroke="#4A1030" strokeWidth="10" />
        <path d="M164 60Q164 46 176 46Q192 48 192 60ZM208 60Q208 46 220 46Q236 48 236 60Z" fill="#F2455B" />
      </svg>
      <svg className="arm" aria-hidden="true" viewBox="0 0 60 70" fill="none"><path d="M55 59C27 57 9 37 5 5" stroke="#4A1030" strokeWidth="10" strokeLinecap="round" /></svg>
      <svg className="arm right" aria-hidden="true" viewBox="0 0 60 70" fill="none"><path d="M5 59C33 57 51 37 55 5" stroke="#4A1030" strokeWidth="10" strokeLinecap="round" /></svg>
      {/* The button is for the keyboard and for screen readers. Its click comes here too. */}
      <div className="bill" style={open ? { height: paper } : undefined} onClick={turn}>
        <p>{cut ? 'At least' : 'You paid'} <b style={{ fontSize: `calc(${size.toFixed(2)} * var(--s))` }}>{sum}</b></p>
        <svg className="face" role="img" aria-label="A happy receipt" aria-hidden={open || undefined} viewBox="0 0 60 60">
          <g fill="#4A1030">
            <ellipse cx="9" cy="14" rx="8" ry="11" />
            <ellipse cx="51" cy="14" rx="8" ry="11" />
            <path d="M14 34Q30 40 46 34Q45 56 30 56Q15 56 14 34Z" />
          </g>
          <circle cx="11.5" cy="10" r="3.2" fill="#FFFFFF" />
          <circle cx="53.5" cy="10" r="3.2" fill="#FFFFFF" />
        </svg>
        <button type="button" className="unfold" aria-expanded={open} aria-label={open ? 'Fold the receipt' : 'Show the whole receipt'}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="#4A1030" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 9l7 7 7-7" /></svg>
        </button>
        <svg className="scribble" aria-hidden="true" viewBox="0 0 110 112" fill="none" stroke="#F3B7C9" strokeWidth="7" strokeLinecap="round">
          <path d="M4 8h74M92 8h14M4 32h66M92 32h14M4 56h80M92 56h14M4 80h72M92 80h14M4 104h64M92 104h14" />
        </svg>
        <ul ref={list} className={long ? 'long' : undefined} aria-label="The whole receipt" tabIndex={open && long ? 0 : undefined}>
          {bought.map((item, i) => <li key={`${item.id} ${i}`} style={{ height: row }}><Item item={item} /></li>)}
        </ul>
        <i className="edge" />
      </div>
    </div>
  );
}
