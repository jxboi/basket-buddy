import { useLayoutEffect, useRef, useState } from 'react';
import { Grocery } from '../art/Grocery';
import { Heart } from '../art/Icons';
import { nameFor, NO_SHOP, pictureFor } from '../data';
import { amount, money } from '../savings';
import { getState, isLiked, newest, seenShop, toggleListed, update, useApp } from '../store';
import { NameAndMoney } from './ResultList';
import { isShort } from './ShopName';

const ITEM = 92; // Design pixels
/** Beside the drawing. */
const BESIDE = 274;
/** A name this short stays on one line. */
const SHORT = 14;

/** How tall an item is. In a list that scrolls, half of one stands at the edge, so the cut one says there is more. */
function useItemHeight(count: number) {
  const list = useRef<HTMLUListElement>(null);
  const [height, setHeight] = useState<number>();
  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    const measure = () => {
      const item = ITEM * parseFloat(getComputedStyle(el).getPropertyValue('--u'));
      const room = el.clientHeight;
      setHeight(count * item <= room ? item : room / (Math.max(1, Math.round(room / item - 0.5)) + 0.5));
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, [count]);
  return [list, height] as const;
}

/** What the shopper wants to remember, and where. An item that is taken off fades and stays until the list opens again. */
export function LikedItems() {
  const state = useApp();
  const [list] = useState(() => getState().likes.map(like => newest(getState(), like)));
  const [ul, height] = useItemHeight(list.length);
  if (!list.length) return <span className="no-likes" role="img" aria-label="Nothing liked yet. Tap an item on a receipt to keep it here"><Heart /></span>;
  return (
    <ul ref={ul} className="liked">
      {list.map(like => {
        // Only a price from abroad says its currency
        const price = like.foreign === undefined ? amount(like.price) : money(like.price, like.foreign);
        return (
          <li key={nameFor(like)}>
            <button
              type="button" style={{ height }} aria-pressed={isLiked(state, like)} onClick={() => update(s => toggleListed(s, list, like))}
              aria-label={`Like ${nameFor(like)}, ${price}${like.shop === NO_SHOP ? '' : ` at ${seenShop(like.shop).name}${like.place ? `, ${like.place}` : ''}`}`}
            >
              <Grocery id={pictureFor(like)} />
              {like.name === undefined && !like.place && isShort(like.shop) && nameFor(like).length <= SHORT ? (
                <><b className="what">{nameFor(like)}</b> <span className="money"><b>{price}</b> <span className="where">at {seenShop(like.shop).name}</span></span></>
              ) : <NameAndMoney item={like} money={price} room={BESIDE} letters={19} />}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
