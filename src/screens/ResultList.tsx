import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Grocery } from '../art/Grocery';
import { Heart } from '../art/Icons';
import { nameFor, NO_SHOP, pictureFor, titleFor, type About, type Bought, type ShopId } from '../data';
import { clip, oneLine, twoLines, useLetters, widthOf } from '../names';
import { amount, biggestFirst, dollars, howFar, itemCount, less, money, priceOf, readableCount, savingOf, wayTo, type Found, type Other, type Result } from '../savings';
import { isLiked, seenShop, shortDate, toggleLike, update, useApp } from '../store';
import { isShort } from './ShopName';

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
  item: Bought & Pick<Found, 'shop' | 'away' | 'far' | 'place'>;
  /** What stands above the shop. */
  money: string;
  /** For the name and what is at the right, in design pixels. */
  room: number;
  /** The size of the letters of the name. */
  letters: number;
  /** What it cost on the receipt, for a small line under the name. */
  paid?: number;
  shelfPrice?: { added: boolean };
}
const GAP = 12;
/** What a shop with a long name always keeps. */
const SHOP = 92;
/** The most for the mall or the street under the shop. */
const PLACE = 118;
/** The air at both ends of the tag of a far shop. */
const TAG = 20;

/** The name on two lines, with what was paid under it, and beside them how much and where. Real names have any length, so they are measured. */
export function NameAndMoney({ item, money, room, letters, paid, shelfPrice }: RowProps) {
  useLetters();
  const at = item.shop === NO_SHOP ? '' : seenShop(item.shop).name;
  const known = isShort(item.shop);
  // Names of any length are measured
  const real = item.name !== undefined || !known;
  const width = widthOf(letters, 600);
  const [saved, where] = [widthOf(25, 600)(money), at ? widthOf(16, 400)(`at ${at}`) : 0];
  // A place has any length. Part of its second word says more than none of it
  const way = howFar(item) || clip(item.place ?? '', PLACE, widthOf(16, 400));
  const wide = !way ? 0 : item.far ? widthOf(15, 600)(way) + TAG : widthOf(16, 400)(way);
  const kept = Math.max(known ? where : Math.min(where, SHOP), wide);
  const second = room - GAP - Math.max(kept, saved);
  const priced = paid !== undefined;
  // The tag pushes the shop up beside the first line of the name, unless a price under the name lifts that line too
  const first = item.far && !priced ? second : room - GAP - saved;
  const title = titleFor(item);
  // A single word stands beside both lines at the right
  const lines = real ? twoLines(title, title.includes(' ') ? first : second, second, width) : [];
  // With three lines at the right the shop stands beside both lines of the name, or beside the second one and the price
  const under = width(lines[1] || lines[0] || '');
  const price = priced ? shelfPrice ? dollars(paid) + (shelfPrice.added ? ' · Added' : '') : amount(paid) : '';
  const beside = !real ? 0 : priced ? Math.max(under, widthOf(16, 400)(price)) : way && !known ? Math.max(...lines.map(width)) : under;
  const name = real ? <b className="what">{lines.filter(Boolean).map((line, i) => <span key={i}>{i > 0 && ' '}{line}</span>)}</b> : <TwoLines name={titleFor(item)} />;
  return (
    <>
      {priced ? <span className="bought">{name} {shelfPrice ? <ShelfPrice paid={paid} added={shelfPrice.added} /> : <span className="was">{price}</span>}</span> : name}{' '}
      {/* The shop gives way to the second line of the name */}
      <span className={item.far ? 'money far' : 'money'}><b>{money}</b>{at && <> <span className="where" style={real ? { maxWidth: `calc(${(room - GAP - beside).toFixed(1)} * var(--u))` } : undefined}>at {at}</span></>}{way && <> <span className="way">{way}</span></>}</span>
    </>
  );
}

/** Beside the drawing of an item in the list. */
const BESIDE = 244;

function ShelfPrice({ paid, added }: { paid: number; added: boolean }) {
  return <span className="was">{dollars(paid)}{added && <b className="shelf-added"> · Added</b>}</span>;
}

/** All of a name that may be shortened. */
const spoken = ({ old, paid, ...item }: Other, foreign?: string) =>
  [`Like ${titleFor(item)}`, `paid ${money(paid, foreign)}`, old && `${amount(old.price)} at ${seenShop(old.shop).name} on ${shortDate(old.seen)}`].filter(Boolean).join(', ');

function Rest({ item, purchases, heart, shelf }: { item: Other; purchases: boolean; heart: ReactNode; shelf?: { inline: boolean; added: boolean } }) {
  useLetters();
  const title = titleFor(item);
  const price = shelf ? dollars(item.paid) : amount(item.paid);
  const room = shelf?.inline ? BESIDE : BESIDE - GAP - widthOf(18, 500)(price);
  const width = widthOf(18, purchases ? 600 : 500);
  const lines = item.name === undefined ? [title] : item.old || width(title) <= room ? [oneLine(title, room, width)] : twoLines(title, room, room, width);
  return (
    <>
      <span className="pic"><Grocery id={pictureFor(item)} />{heart}</span>
      <span className={item.name === undefined ? 'what' : 'what real'}>
        {item.name === undefined ? title : lines.map((line, i) => <span key={i}>{i > 0 && ' '}{line}</span>)}
        {shelf?.inline && <ShelfPrice paid={item.paid} added={shelf.added} />}
        {!shelf && item.old && <> <span className="where">{amount(item.old.price)} at <span className="cut">{seenShop(item.old.shop).name}</span> on {shortDate(item.old.seen)}</span></>}
      </span>{' '}
      {!shelf?.inline && <span className="paid">{price}</span>}
    </>
  );
}

// In design pixels: how tall an item with a saving is, and the least it can do with
const ITEM = 92;
const LEAST = 74;
/** The same when it also says how far the shop is. */
const LEAST_FAR = 84;
/** One of the rest beside it. */
const SMALLER = 64 / ITEM;
/** The dotted line between them. */
const LINE = 20;
// On a receipt with no savings, five rows are 76 tall and eight can fit at 61.
const PURCHASE = 76;
const LEAST_PURCHASE = 61;

/**
 * How tall an item with a saving is, in a list that shows `most` at once. When not all fit, the last one in view
 * is cut in half, so it is clear that there is more. They get a little taller or lower for that.
 */
function itemHeight(most: number, savings: number, rest: number, least: number, ideal: number, line: number, smaller: number) {
  const all = savings + rest;
  const whole = (most - line) / (savings + rest * smaller);
  if (whole >= least) return Math.min(ideal, whole);
  // With this many in full above the one that is cut
  const heights = Array.from({ length: Math.max(1, all - 1) }, (_, i) => i + 1).map(n =>
    n < savings ? most / (n + 0.5) : (most - line) / (savings + (n - savings + 0.5) * smaller));
  const fit = heights.filter(height => height >= least);
  return (fit.length ? fit : heights.slice(0, 1)).reduce((a, b) => (Math.abs(b - ideal) < Math.abs(a - ideal) ? b : a), Infinity);
}

/** How tall a row is on this phone, and how much of the list shows at most. */
function useRoom(savings: number, rest: number, away: boolean, inlineShelfPrice: boolean) {
  const list = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState({ item: ITEM, rest: ITEM * SMALLER, line: LINE, most: Infinity });
  useLayoutEffect(() => {
    const el = list.current!;
    const measure = () => {
      const u = parseFloat(getComputedStyle(el).getPropertyValue('--u'));
      const around = el.offsetHeight - el.querySelector('ul')!.clientHeight;
      const below = el.nextElementSibling;
      // Keep the footer inside the clipped receipt area even when layout measurements round up.
      const footer = below ? Math.ceil(below.getBoundingClientRect().height) + 1 : 0;
      const most = Math.max(0, el.parentElement!.clientHeight - around - footer);
      if (!savings) {
        const least = (inlineShelfPrice ? 68 : LEAST_PURCHASE) * u;
        const row = most >= rest * least ? Math.min(PURCHASE * u, most / rest) : most / (Math.max(1, Math.floor(most / least - 0.5)) + 0.5);
        return setRoom({ item: 0, rest: row, line: 0, most });
      }
      const line = rest ? LINE * u : 0;
      const smaller = inlineShelfPrice ? 76 / ITEM : SMALLER;
      const least = away ? LEAST_FAR : inlineShelfPrice ? 80 : LEAST;
      const item = itemHeight(most, savings, rest, least * u, ITEM * u, line, smaller);
      setRoom({ item, rest: item * smaller, line, most });
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el.parentElement!);
    if (el.nextElementSibling) watch.observe(el.nextElementSibling);
    return () => watch.disconnect();
  }, [savings, rest, away, inlineShelfPrice]);
  return [list, room] as const;
}

function note({ foreign, unknown, newPrices = 0 }: Result, again: boolean) {
  if (foreign !== undefined) return 'I only know Singapore prices';
  if (!unknown) return 'You got the best price';
  if (again || !newPrices) return 'Nothing to compare yet';
  return `Your receipt adds ${newPrices} new ${newPrices === 1 ? 'price' : 'prices'}`;
}

/**
 * The yellow receipt: what costs less, and where, with the biggest saving first. Under a dotted line is everything else that was bought.
 * Each item can be liked, and `from` is the shop on the receipt.
 * With `printing` it comes out like a receipt from a till, and with `pegged` it hangs from a red peg.
 */
export function ResultList({ result, from, printing = false, pegged = false, again = false, retry, shelf }: {
  result: Result; from: ShopId; retry?: () => void; again?: boolean; printing?: boolean; pegged?: boolean;
  shelf?: { added: string; marked: ReadonlySet<string>; place: string };
}) {
  const { paid, rest, cut, compared } = result;
  // Receipts from before 31 December 2026 were kept in the order of the shops
  const items = biggestFirst(result.items);
  const count = readableCount(result);
  const paidForItems = money(paid, result.foreign);
  const purchaseNote = !cut || result.foreign !== undefined ? note(result, again)
    : compared === undefined ? undefined
    : compared > 0 ? 'Best price on the compared items' : 'No prices to compare yet';
  const saving = savingOf(result);
  const state = useApp();
  // The heart that pops. One that was red already when the list opened stays still.
  const [popped, setPopped] = useState<string | null>(null);
  const like = (item: Found | Other) => {
    setPopped(nameFor(item));
    const price = priceOf(item, from, result.foreign);
    if (shelf?.place && !('shop' in item)) price.place = shelf.place;
    update(s => toggleLike(s, { ...item, ...price }));
  };
  const heart = (item: About) => <Heart liked={isLiked(state, item)} className={isLiked(state, item) && popped === nameFor(item) ? 'heart pop' : 'heart'} />;
  const purchases = !items.length;
  const inlineShelfPrice = Boolean(shelf && (!purchases || shelf.marked.size));
  const [list, room] = useRoom(items.length, rest.length, items.some(item => wayTo(item) !== ''), inlineShelfPrice);
  const content = items.length * room.item + room.line + rest.length * room.rest;
  const high = Math.min(content, room.most);
  const long = content > high + 1;

  const total = shelf ? <><span className="fold" aria-hidden="true" /><span className="shelf-count">{itemCount(count)}</span><b className="added">{shelf.added}</b></> : (
    <>
      <span className="fold" aria-hidden="true" />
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
      <div ref={list} className={`list${purchases ? ' purchases' : ''}${long ? ' long' : ''}`}>
        <ul aria-label={shelf ? 'Shelf items' : purchases ? 'What you bought' : rest.length ? 'The whole receipt, what costs less elsewhere first' : 'Items that cost less elsewhere'} tabIndex={long ? 0 : undefined} style={{ height: high }}>
          {items.map((item, i) => {
            const { id, shop: at, paid, price } = item;
            const way = wayTo(item);
            const added = shelf?.marked.has(id) ?? false;
            return (
              <li key={`${id} ${i}`} style={{ height: room.item }}>
                <button
                  type="button" className="item" aria-pressed={isLiked(state, item)} onClick={() => like(item)}
                  aria-label={`Like ${titleFor(item)}, ${shelf ? 'shelf price' : 'paid'} ${dollars(paid)}${added ? ', added' : ''}, ${dollars(paid - price)} less at ${seenShop(at).name}${way && `, ${way}`}`}
                >
                  <span className="pic"><Grocery id={pictureFor(item)} />{heart(item)}</span>
                  <NameAndMoney item={item} money={less(paid - price)} room={BESIDE} letters={pegged ? 18 : 19} paid={paid} shelfPrice={shelf && { added }} />
                </button>
              </li>
            );
          })}
          {!purchases && rest.length > 0 && <li className="between" aria-hidden="true" style={{ height: room.line }} />}
          {rest.map((item, i) => {
            const bought = !shelf && purchases && item.printed ? { ...item, name: item.printed } : item;
            const added = shelf?.marked.has(item.id) ?? false;
            const label = shelf ? `Like ${titleFor(item)}, shelf price ${dollars(item.paid)}${added ? ', added' : ''}` : spoken(bought, result.foreign);
            return (
              <li key={`other ${i}`} style={{ height: room.rest }}>
                {/* The like is about the product, also where the row shows the printed words */}
                <button type="button" className="other" aria-pressed={isLiked(state, item)} aria-label={label} onClick={() => like(item)}>
                  <Rest item={bought} purchases={purchases} heart={heart(item)} shelf={shelf && { inline: inlineShelfPrice, added }} />
                </button>
              </li>
            );
          })}
        </ul>
        <div className="total">{total}</div>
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
