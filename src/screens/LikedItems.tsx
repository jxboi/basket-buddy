import { useState } from 'react';
import { Grocery } from '../art/Grocery';
import { Heart } from '../art/Icons';
import { nameOf, shop } from '../data';
import { amount } from '../savings';
import { getState, isLiked, toggleListed, update, useApp } from '../store';

/** What the shopper wants to remember, and where. An item that is taken off fades and stays until the list opens again. */
export function LikedItems() {
  const state = useApp();
  const [list] = useState(() => getState().likes);
  if (!list.length) return <span className="no-likes" role="img" aria-label="Nothing liked yet. Tap an item on a receipt to keep it here"><Heart /></span>;
  return (
    <ul className="liked">
      {list.map(like => (
        <li key={`${like.id} ${like.shop}`}>
          <button
            type="button" aria-pressed={isLiked(state, like)} onClick={() => update(s => toggleListed(s, list, like))}
            aria-label={`Like ${nameOf(like.id)}, ${amount(like.price)} at ${shop(like.shop).name}`}
          >
            <Grocery id={like.id} />
            <b className="what">{nameOf(like.id)}</b>{' '}
            <span className="money"><b>{amount(like.price)}</b> <span className="where">at {shop(like.shop).name}</span></span>
          </button>
        </li>
      ))}
    </ul>
  );
}
