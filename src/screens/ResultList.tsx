import { useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Grocery } from '../art/Grocery';
import { Heart } from '../art/Icons';
import { nameFor, pictureFor, shop, titleFor } from '../data';
import { calm } from '../motion';
import { amount, dollars, less, savingOf, type Found, type Result } from '../savings';
import { isLiked, shortDate, toggleLike, update, useApp } from '../store';

const Change = ({ from, to }: { from: number; to: number }) => (
  <span className="change">
    {amount(from)}
    <svg role="img" aria-label="to" viewBox="0 0 16 12" fill="none" stroke="#6B3420" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 6H14M10 2L14 6L10 10" />
    </svg>
    {amount(to)}
  </span>
);

const TEETH = Array.from({ length: 21 }, (_, i) => `L${346 - i * 17.3} ${i % 2 ? 16 : 4}`).join('');

/** The most letters that fit on one of the two lines. */
const WIDEST = 15;

/**
 * The name on two lines, as even as they can be. The browser would keep both lines clear of the
 * longest words at the right, but the first one stands beside the short saving and has more room.
 */
export function TwoLines({ name }: { name: string }) {
  const words = name.split(' ');
  const cut = (n: number) => [words.slice(0, n).join(' '), words.slice(n).join(' ')] as const;
  const longer = (n: number) => Math.max(...cut(n).map(line => line.length));
  const best = words.map((_, n) => n).slice(1).reduce((a, b) => (longer(b) < longer(a) ? b : a), 1);
  // A name from a real receipt can be too long for that. Then it gets smaller letters and breaks where it can.
  if (longer(best) > WIDEST) return <b className="what long-name">{name}</b>;
  const [first, second] = cut(best);
  return <b className="what"><span>{first}</span> <span>{second}</span></b>;
}

// In design pixels: how tall an item is, the least it can do with, and one of the rest
const ITEM = 92;
const LEAST = 74;
const REST = 64;
const SLIDE = 450;

/** How tall an item is on this phone, and how much of the list shows at most. */
function useRoom(count: number) {
  const list = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState({ item: ITEM, rest: REST, most: Infinity });
  useLayoutEffect(() => {
    const el = list.current!;
    const measure = () => {
      const u = parseFloat(getComputedStyle(el).getPropertyValue('--u'));
      const around = el.offsetHeight - el.querySelector('ul')!.clientHeight;
      const most = el.parentElement!.clientHeight - around;
      // With too many for this phone, half an item stands at the edge, so the cut one says there is more
      const fit = most >= count * LEAST * u ? count : Math.max(1, Math.floor(most / (LEAST * u) - 0.5)) + 0.5;
      setRoom({ item: Math.min(ITEM * u, most / fit), rest: REST * u, most });
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el.parentElement!);
    return () => watch.disconnect();
  }, [count]);
  return [list, room] as const;
}

/**
 * The yellow receipt with what costs less, and where. The arrow shows everything else that was bought.
 * With `printing` it comes out like a receipt from a till, and with `pegged` it hangs from a red peg.
 */
export function ResultList({ result, printing = false, pegged = false }: { result: Result; printing?: boolean; pegged?: boolean }) {
  const { paid, items, rest } = result;
  const saving = savingOf(result);
  const state = useApp();
  // The heart that pops. One that was red already when the list opened stays still.
  const [popped, setPopped] = useState<string | null>(null);
  const like = (item: Found) => {
    setPopped(item.id);
    // The price of one, also when more were bought
    update(s => toggleLike(s, { ...item, price: item.price / (item.quantity ?? 1) }));
  };
  const [list, room] = useRoom(items.length);
  const scroller = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  // The rest stays until it has folded away
  const [whole, setWhole] = useState(false);
  const frame = useRef(0);
  const closed = items.length * room.item;
  const full = closed + (open ? rest.length * room.rest : 0);
  const high = Math.min(full, room.most);
  const long = full > high + 1;

  /** Slides to what was added, or back to the first item. */
  const turn = () => {
    const to = open ? 0 : Math.max(0, closed + rest.length * room.rest - room.most);
    flushSync(() => {
      setOpen(!open);
      setWhole(true);
    });
    const ul = scroller.current!;
    const from = ul.scrollTop;
    const start = performance.now();
    const step = (now: number) => {
      const t = calm() ? 1 : Math.min(1, Math.max(0, now - start) / SLIDE);
      ul.scrollTop = from + (to - from) * (1 - (1 - t) ** 3);
      if (t < 1) frame.current = requestAnimationFrame(step);
      else if (open) setWhole(false);
    };
    cancelAnimationFrame(frame.current);
    step(start);
  };

  const total = (
    <>
      <span className="fold" aria-hidden="true">
        {rest.length > 0 && <svg viewBox="0 0 24 24" fill="none" stroke="#6B3420" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 9l7 7 7-7" /></svg>}
      </span>
      <b>All together</b>
      <span className="money"><b>{less(saving)}</b><Change from={paid} to={paid - saving} /></span>
    </>
  );
  return (
    <div className={`room${printing ? ' printing' : ''}${pegged ? ' pegged' : ''}`}>
      <div ref={list} className={`list${open ? ' open' : ''}${long ? ' long' : ''}`}>
        <ul ref={scroller} aria-label={open ? 'The whole receipt' : 'Items that cost less elsewhere'} tabIndex={long ? 0 : undefined} style={{ height: high }}>
          {items.map((item, i) => {
            const { id, shop: at, paid, price } = item;
            const liked = isLiked(state, item);
            return (
              <li key={`${id} ${i}`} style={{ height: room.item }}>
                <button
                  type="button" className="item" aria-pressed={liked} onClick={() => like(item)}
                  aria-label={`Like ${nameFor(item)}, ${dollars(paid - price)} less at ${shop(at).name}`}
                >
                  <span className="pic"><Grocery id={pictureFor(item)} /><Heart liked={liked} className={liked && popped === id ? 'heart pop' : 'heart'} /></span>
                  <TwoLines name={titleFor(item)} />{' '}
                  <span className="money"><b>{less(paid - price)}</b> <span className="where">at {shop(at).name}</span></span>
                </button>
              </li>
            );
          })}
          {whole && rest.map((item, i) => ({ ...item, title: titleFor(item), i })).map(({ paid, old, title, i, ...item }) => (
            <li key={`${item.id} ${i}`} className="other" style={{ height: room.rest }}>
              <Grocery id={pictureFor(item)} />
              <span className={title.length > 30 ? 'what long-name' : 'what'}>
                {title}
                {old && <> <span className="where">{amount(old.price)} at {shop(old.shop).name} on {shortDate(old.seen)}</span></>}
              </span>{' '}
              <span className="paid">{amount(paid)}</span>
            </li>
          ))}
        </ul>
        {rest.length > 0 ? (
          <button type="button" className="total" aria-expanded={open} onClick={turn}>
            {total}
            <span className="spoken">{open ? 'Show only what costs less elsewhere' : 'Show the whole receipt'}</span>
          </button>
        ) : <div className="total">{total}</div>}
        <svg className="teeth" aria-hidden="true" viewBox="0 0 346 18" preserveAspectRatio="none"><path d={`M0 0H346${TEETH}Z`} fill="#FFD34E" /></svg>
        {pegged && <i className="peg" />}
      </div>
    </div>
  );
}
