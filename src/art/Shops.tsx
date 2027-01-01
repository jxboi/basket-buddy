import type { ReactNode } from 'react';
import { shopId } from '../answer';
import { shop, type KnownShopId, type ShopId } from '../data';
import { start, useLetters, widthOf } from '../names';
import type { Where } from '../shopLine';
import { seenShop } from '../store';

const DOORS: Record<KnownShopId, string> = {
  fairprice: '#3F7FD6',
  shengsiong: '#F2A93B',
  giant: '#4DB583',
  coldstorage: '#E8703F',
  donki: '#8E6BD8',
  ustars: '#3A9C98',
};

/** The room for its name. */
const SIGN = 244;

/** A full-size shop front, 276 wide, for the street. */
export function ShopFront({ id, x }: { id: ShopId; x: number }) {
  useLetters();
  const { name, colour } = seenShop(id);
  return <Front x={x} id={id} colour={colour} sign={<text x="138" y="93" textAnchor="middle" fill="#4A1030" fontSize="30" fontWeight="600">{start(name, SIGN, widthOf(30, 600))}</text>} />;
}

/** The same with what somebody types on its sign, and a question mark before that. */
export function TypedFront({ shop: name, place }: Where) {
  useLetters();
  // Smaller letters for a long name, and then only its start
  const line = (text: string, most: number, weight: number, y: number) => {
    const size = [most, most * 0.85, most * 0.7].find(size => widthOf(size, weight)(text) <= SIGN) ?? most * 0.7;
    return <text x="138" y={y} textAnchor="middle" fill="#4A1030" fontSize={size} fontWeight={weight}>{start(text, SIGN, widthOf(size, weight))}</text>;
  };
  const id = shopId(name);
  return <Front x={0} id={id} colour={shop(id).colour} sign={!name ? line('?', 34, 700, 95) : place ? <>{line(name, 27, 600, 82)}{line(place, 18, 500, 106)}</> : line(name, 30, 600, 93)} />;
}

function Front({ id, x, colour, sign }: { id: ShopId; x: number; colour: string; sign: ReactNode }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <rect x="12" y="70" width="252" height="250" rx="10" fill="#FFF6E6" />
      <rect x="0" y="46" width="276" height="74" rx="18" fill={colour} />
      {sign}
      {Array.from({ length: 6 }, (_, i) => (
        <path key={i} d={`M${i * 46} 118h46v24a23 23 0 0 1-46 0Z`} fill={i % 2 ? '#FFFFFF' : colour} />
      ))}
      <rect x="34" y="190" width="104" height="80" rx="12" fill="#BFE6F5" />
      <path d="M164 320V206Q164 190 180 190H226Q242 190 242 206V320Z" fill={DOORS[id as KnownShopId] ?? '#A87430'} />
      <circle cx="178" cy="262" r="5" fill="#FFFFFF" />
    </g>
  );
}

/** A little smiling shop, or a surprised one while it is picked up. The `minus` or the `pencil` is part of it, so that they move together. One with a `label` is a character of its own on the page. */
export function MapShop({ colour, held = false, minus = false, pencil = false, wall = '#FFF6E6', label }: { colour: string; held?: boolean; minus?: boolean; pencil?: boolean; wall?: string; label?: string }) {
  return (
    <svg {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })} viewBox="0 0 96 104" fill="none">
      <ellipse cx="48" cy="102" rx="30" ry="6" fill="#4A1030" opacity={held ? 0.18 : 0} />
      <g className="lift">
        <rect x="9" y="22" width="78" height="80" rx="8" fill={wall} />
        <path d="M14 8H82Q88 8 89 14L92 35H4L7 14Q8 8 14 8Z" fill={colour} />
        {Array.from({ length: 5 }, (_, i) => (
          <path key={i} d={`M${4 + i * 17.6} 34h17.6v10a8.8 8.8 0 0 1-17.6 0Z`} fill={i % 2 ? '#FFFFFF' : colour} />
        ))}
        <ellipse cx="35" cy="70" rx="4.6" ry="6.2" fill="#4A1030" />
        <ellipse cx="61" cy="70" rx="4.6" ry="6.2" fill="#4A1030" />
        <circle cx="36.5" cy="67.5" r="1.8" fill="#FFFFFF" />
        <circle cx="62.5" cy="67.5" r="1.8" fill="#FFFFFF" />
        {held ? <ellipse cx="48" cy="85" rx="6" ry="7" fill="#4A1030" /> : <path d="M40 80Q48 93 56 80Z" fill="#4A1030" />}
        {pencil && (
          <g className="pencil">
            <circle cx="9" cy="11" r="14" fill="#4A1030" stroke="#FFFFFF" strokeWidth="3" />
            <path d="M3 17l.8-3.6L11.4 5.8a1.9 1.9 0 0 1 2.7 0a1.9 1.9 0 0 1 0 2.7L6.6 16.2z" fill="#FFFFFF" stroke="#FFFFFF" strokeWidth="1.6" strokeLinejoin="round" />
          </g>
        )}
        {minus && (
          <>
            <circle cx="9" cy="11" r="14" fill="#F2455B" stroke="#FFFFFF" strokeWidth="3" />
            <path d="M3 11H15" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
          </>
        )}
      </g>
    </svg>
  );
}

/** Where the first shop will stand. The dashes meet at the corners of the roof. */
export const ShopOutline = () => (
  <svg aria-hidden="true" viewBox="0 0 96 104" fill="none" stroke="#4A1030" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="6 7">
    <path d="M14 8H82Q88 8 89 14L92 36Q92 44 86 46V94Q86 102 78 102H18Q10 102 10 94V46Q4 44 4 36L7 14Q8 8 14 8Z" />
  </svg>
);
