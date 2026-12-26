import { useEffect, useState } from 'react';
import { ShopFront } from '../art/Shops';
import { go } from '../router';
import type { ShopId } from '../data';
import { getState, mustAsk, repeated, tripReceipt } from '../store';
import { Screen } from './Screen';

// The last shop comes to a stop after 1.7 seconds
const WAIT = 2000;
const next = () => {
  const state = getState();
  go(repeated(state) ? 'repeat' : mustAsk(state) ? 'question' : 'savings', { replace: true });
};

/** The first ones that fit the time. The approved picture starts with Sheng Siong. */
const STREET: readonly ShopId[] = ['shengsiong', 'giant', 'coldstorage', 'fairprice', 'donki', 'ustars'];

/** Two shops from the ones that are being compared, or fewer when there are no more. */
function passing(): ShopId[] {
  const state = getState();
  return STREET.filter(id => id !== tripReceipt(state).shop && !state.off.includes(id)).slice(0, 2);
}

const Leg = ({ x, swing }: { x: number; swing: string }) => (
  <g transform={`translate(${x} 176)`}>
    <g className={swing}>
      <path d="M0 0V42" stroke="#4A1030" strokeWidth="10" strokeLinecap="round" />
      <path d="M-6 46Q-6 36 4 36Q22 38 24 50Q24 54 20 54H-2Q-6 54 -6 46Z" fill="#F2455B" />
    </g>
  </g>
);
const Arm = ({ x, swing }: { x: number; swing: string }) => (
  <g transform={`translate(${x} 112)`}>
    <path className={swing} d="M0 0Q2 26 20 30" stroke="#4A1030" strokeWidth="9" strokeLinecap="round" />
  </g>
);

export function Loading() {
  const [shops] = useState(passing);
  useEffect(() => {
    const timer = setTimeout(next, WAIT);
    return () => clearTimeout(timer);
  }, []);
  return (
    <Screen name="loading" label="Checking the shops">
      <div className="sky"><h1>Checking<br />the shops...</h1></div>
      <svg className="street" aria-hidden="true" viewBox="0 0 780 320" fill="none">
        {/* The last one always stands in the second place, where the street stops */}
        {shops.map((id, i) => <ShopFront key={id} id={id} x={57 + 390 * (2 - shops.length + i)} />)}
      </svg>
      <svg className="runner" role="img" aria-label="Your receipt running past the shops" viewBox="0 0 200 250" fill="none">
        <ellipse cx="100" cy="238" rx="56" ry="7" fill="#4A1030" opacity=".16" />
        <g className="bob">
          <Leg x={84} swing="swing-a" />
          <Leg x={116} swing="swing-b" />
          <Arm x={142} swing="swing-b" />
          <g transform="rotate(5 100 100)">
            <path d="M56 14H144Q152 14 152 22V184L141 174L130 184L119 174L108 184L97 174L86 184L75 174L64 184L48 174V22Q48 14 56 14Z" fill="#FFFFFF" />
            <path d="M66 36H112M124 36H134M66 52H100M124 52H134" stroke="#F3B7C9" strokeWidth="6" strokeLinecap="round" />
            <ellipse cx="82" cy="92" rx="8" ry="11" fill="#4A1030" />
            <ellipse cx="122" cy="92" rx="8" ry="11" fill="#4A1030" />
            <circle cx="84.5" cy="88" r="3.2" fill="#FFFFFF" />
            <circle cx="124.5" cy="88" r="3.2" fill="#FFFFFF" />
            <path d="M91 112Q102 116 113 112Q112 128 102 128Q92 128 91 112Z" fill="#4A1030" />
          </g>
          <Arm x={58} swing="swing-a" />
        </g>
      </svg>
      <button type="button" className="cover" aria-label="Skip to the result" onClick={next} />
    </Screen>
  );
}
