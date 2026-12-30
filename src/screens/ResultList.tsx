import { useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Grocery } from '../art/Grocery';
import { Heart } from '../art/Icons';
import { nameFor, pictureFor, shop, SHOPS, titleFor, type Bought } from '../data';
import { calm } from '../motion';
import { oneLine, twoLines, useLetters, widthOf } from '../names';
import { amount, dollars, howFar, itemCount, less, money, readableCount, savingOf, type Found, type Other, type Result } from '../savings';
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

/**
 * The name on two lines, as even as they can be. The browser would keep both lines clear of the
 * longest words at the right, but the first one stands beside the short saving and has more room.
 */
export function TwoLines({ name }: { name: string }) {
  const words = name.split(' ');
  const cut = (n: number) => [words.slice(0, n).join(' '), words.slice(n).join(' ')] as const;
  const longer = (n: number) => Math.max(...cut(n).map(line => line.length));
  const best = words.map((_, n) => n).slice(1).reduce((a, b) => (longer(b) < longer(a) ? b : a), 1);
  const [first, second] = cut(best);
  return <b className="what"><span>{first}</span> <span>{second}</span></b>;
}

interface RowProps {
  item: Bought & Pick<Found, 'shop' | 'away' | 'far'>;
  /** What stands above the shop. */
  money: string;
  /** For the name and what is at the right, in design pixels. */
  room: number;
  /** The size of the letters of the name. */
  letters: number;
}
const GAP = 12;
/** What a shop with a long name always keeps. */
const SHOP = 92;
/** The air at both ends of the tag of a far shop. */
const TAG = 20;

/** The name on two lines, and beside them how much and where. Real names have any length, so they are measured. */
export function NameAndMoney({ item, money, room, letters }: RowProps) {
  useLetters();
  const { name: at } = shop(item.shop);
  const real = item.name !== undefined;
  const width = widthOf(letters, 600);
  const [amount, where] = [widthOf(25, 600)(money), widthOf(16, 400)(`at ${at}`)];
  const way = howFar(item);
  const wide = !way ? 0 : item.far ? widthOf(15, 600)(way) + TAG : widthOf(16, 400)(way);
  const known = SHOPS.some(s => s.id === item.shop);
  const kept = Math.max(known ? where : Math.min(where, SHOP), wide);
  const second = room - GAP - Math.max(kept, amount);
  // The tag pushes the shop up beside the first line of the name
  const first = item.far ? second : room - GAP - amount;
  const title = titleFor(item);
  // A single word stands beside both lines at the right
  const lines = real ? twoLines(title, title.includes(' ') ? first : second, second, width) : [];
  // With three lines at the right the shop stands beside both lines of the name
  const beside = !real ? 0 : way && !known ? Math.max(...lines.map(width)) : width(lines[1] || lines[0]!);
  return (
    <>
      {real ? <b className="what">{lines.filter(Boolean).map((line, i) => <span key={i}>{i > 0 && ' '}{line}</span>)}</b> : <TwoLines name={titleFor(item)} />}{' '}
      {/* The shop gives way to the second line of the name */}
      <span className={item.far ? 'money far' : 'money'}><b>{money}</b> <span className="where" style={real ? { maxWidth: `calc(${(room - GAP - beside).toFixed(1)} * var(--u))` } : undefined}>at {at}</span>{way && <> <span className="way">{way}</span></>}</span>
    </>
  );
}

/** Beside the drawing of an item in the list. */
const BESIDE = 244;

/** All of a name that may be shortened. */
const spoken = ({ old, paid, ...item }: Other) =>
  [titleFor(item), amount(paid), old && `${amount(old.price)} at ${shop(old.shop).name} on ${shortDate(old.seen)}`].filter(Boolean).join(', ');

function Rest({ item, purchases }: { item: Other; purchases: boolean }) {
  useLetters();
  const title = titleFor(item);
  const room = BESIDE - GAP - widthOf(18, 500)(amount(item.paid));
  const width = widthOf(18, purchases ? 600 : 500);
  const lines = item.name === undefined ? [title] : item.old || width(title) <= room ? [oneLine(title, room, width)] : twoLines(title, room, room, width);
  return (
    <>
      <Grocery id={pictureFor(item)} />
      <span className={item.name === undefined ? 'what' : 'what real'}>
        {item.name === undefined ? title : lines.map((line, i) => <span key={i}>{i > 0 && ' '}{line}</span>)}
        {item.old && <> <span className="where">{amount(item.old.price)} at <span className="cut">{shop(item.old.shop).name}</span> on {shortDate(item.old.seen)}</span></>}
      </span>{' '}
      <span className="paid">{amount(item.paid)}</span>
    </>
  );
}

// In design pixels: how tall an item is, the least it can do with, and one of the rest
const ITEM = 92;
const LEAST = 74;
/** The same when it also says how far the shop is. */
const LEAST_FAR = 84;
const REST = 64;
// On a receipt with no savings, five rows are 76 tall and eight can fit at 61.
const PURCHASE = 76;
const LEAST_PURCHASE = 61;
const SLIDE = 450;

/** How tall an item is on this phone, and how much of the list shows at most. */
function useRoom(count: number, least: number, ideal: number) {
  const list = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState({ item: ITEM, rest: REST, most: Infinity });
  useLayoutEffect(() => {
    const el = list.current!;
    const measure = () => {
      const u = parseFloat(getComputedStyle(el).getPropertyValue('--u'));
      const around = el.offsetHeight - el.querySelector('ul')!.clientHeight;
      const below = el.nextElementSibling;
      // Keep the footer inside the clipped receipt area even when layout measurements round up.
      const footer = below ? Math.ceil(below.getBoundingClientRect().height) + 1 : 0;
      const most = Math.max(0, el.parentElement!.clientHeight - around - footer);
      // With too many for this phone, half an item stands at the edge, so the cut one says there is more. They may be a little taller for that.
      const item = most >= count * least * u ? Math.min(ideal * u, most / count) : most / (Math.max(1, Math.floor(most / (least * u) - 0.5)) + 0.5);
      setRoom({ item, rest: REST * u, most });
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el.parentElement!);
    if (el.nextElementSibling) watch.observe(el.nextElementSibling);
    return () => watch.disconnect();
  }, [count, least, ideal]);
  return [list, room] as const;
}

function note({ foreign, unknown, newPrices = 0 }: Result, again: boolean) {
  if (foreign !== undefined) return 'I only know Singapore prices';
  if (!unknown) return 'You got the best price';
  if (again || !newPrices) return 'Nothing to compare yet';
  return `Your receipt adds ${newPrices} new ${newPrices === 1 ? 'price' : 'prices'}`;
}

/**
 * The yellow receipt with what costs less, and where. The arrow shows everything else that was bought.
 * With `printing` it comes out like a receipt from a till, and with `pegged` it hangs from a red peg.
 */
export function ResultList({ result, printing = false, pegged = false, again = false, retry }: { result: Result; retry?: () => void; again?: boolean; printing?: boolean; pegged?: boolean }) {
  const { paid, items, rest, cut, compared } = result;
  const count = readableCount(result);
  const paidForItems = money(paid, result.foreign);
  const purchaseNote = !cut || result.foreign !== undefined ? note(result, again)
    : compared === undefined ? undefined
    : compared > 0 ? 'Best price on the compared items' : 'No prices to compare yet';
  const saving = savingOf(result);
  const state = useApp();
  // The heart that pops. One that was red already when the list opened stays still.
  const [popped, setPopped] = useState<string | null>(null);
  const like = (item: Found) => {
    setPopped(item.id);
    // The price of one, also when more were bought
    update(s => toggleLike(s, { ...item, price: item.price / (item.quantity ?? 1) }));
  };
  const purchases = !items.length;
  const least = items.some(item => item.away !== undefined) ? LEAST_FAR : LEAST;
  const [list, room] = useRoom(purchases ? rest.length : items.length, purchases ? LEAST_PURCHASE : least, purchases ? PURCHASE : ITEM);
  const scroller = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  // The rest stays until it has folded away
  const [whole, setWhole] = useState(false);
  const frame = useRef(0);
  const row = purchases ? room.item : room.rest;
  const closed = items.length * room.item;
  const full = closed + rest.length * row;
  const more = !purchases && rest.length > 0;
  const expanded = open && more;
  const content = purchases || expanded ? full : closed;
  const high = Math.min(content, room.most);
  const long = content > high + 1;

  /** Slides to what was added, or back to the first item. */
  const turn = () => {
    const to = open ? 0 : Math.max(0, full - room.most);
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
        {more && <svg viewBox="0 0 24 24" fill="none" stroke="#6B3420" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 9l7 7 7-7" /></svg>}
      </span>
      {purchases ? (
        <>
          <b>{cut ? itemCount(count) : 'You paid'}</b>
          <span className="money"><b>{paidForItems}</b></span>
          {purchaseNote && <span className="adds">{purchaseNote}</span>}
        </>
      ) : (
        <>
          <b>All together</b>
          <span className="money">{saving ? <><b>{less(saving)}</b>{!cut && <Change from={paid} to={paid - saving} />}</> : <b>{cut ? itemCount(count) + ' · ' + paidForItems : dollars(paid)}</b>}</span>
        </>
      )}
    </>
  );
  return (
    <div className={`room${printing ? ' printing' : ''}${pegged ? ' pegged' : ''}`}>
      <div ref={list} className={`list${purchases ? ' purchases' : ''}${expanded ? ' open' : ''}${long ? ' long' : ''}${!cut || whole ? ' animate-fold' : ''}`}>
        <ul ref={scroller} aria-label={purchases ? 'What you bought' : expanded ? 'The whole receipt' : 'Items that cost less elsewhere'} tabIndex={long ? 0 : undefined} style={{ height: high }}>
          {items.map((item, i) => {
            const { id, shop: at, paid, price } = item;
            const liked = isLiked(state, item);
            const way = howFar(item);
            return (
              <li key={`${id} ${i}`} style={{ height: room.item }}>
                <button
                  type="button" className="item" aria-pressed={liked} onClick={() => like(item)}
                  aria-label={`Like ${nameFor(item)}, ${dollars(paid - price)} less at ${shop(at).name}${way && `, ${way}`}`}
                >
                  <span className="pic"><Grocery id={pictureFor(item)} /><Heart liked={liked} className={liked && popped === id ? 'heart pop' : 'heart'} /></span>
                  <NameAndMoney item={item} money={less(paid - price)} room={BESIDE} letters={pegged ? 18 : 19} />
                </button>
              </li>
            );
          })}
          {(purchases || whole) && rest.map((item, i) => {
            const bought = purchases && item.printed ? { ...item, name: item.printed } : item;
            return (
              <li key={`other ${i}`} className="other" aria-label={bought.name && spoken(bought)} style={{ height: row }}>
                <Rest item={bought} purchases={purchases} />
              </li>
            );
          })}
        </ul>
        {more ? (
          <button type="button" className="total" aria-expanded={expanded} onClick={turn}>
            {total}
            <span className="spoken">{expanded ? 'Show only what costs less elsewhere' : 'Show the whole receipt'}</span>
          </button>
        ) : <div className="total">{total}</div>}
        <svg className="teeth" aria-hidden="true" viewBox="0 0 346 18" preserveAspectRatio="none"><path d={`M0 0H346${TEETH}Z`} fill="#FFD34E" /></svg>
        {pegged && <i className="peg" />}
      </div>
      {cut && (
        <div className="cut-result">
          <p>{compared === undefined ? 'End cut off' : `End cut off · ${compared} of ${count} items compared`}</p>
          {!purchases && saving > 0 && <p className="visible-items">{itemCount(count)} · {paidForItems}</p>}
          {retry && <button type="button" className="retry-photo" onClick={retry}>Pick another photo</button>}
        </div>
      )}
    </div>
  );
}
