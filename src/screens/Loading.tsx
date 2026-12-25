import { useEffect } from 'react';
import { ShopFront } from '../art/Shops';
import { go } from '../router';
import { getState, repeated } from '../store';
import { Screen } from './Screen';

// The third shop comes to a stop at 4.4 seconds
const WAIT = 4600;
const next = () => go(repeated(getState()) ? 'repeat' : 'coins', { replace: true });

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
  useEffect(() => {
    const timer = setTimeout(next, WAIT);
    return () => clearTimeout(timer);
  }, []);
  return (
    <Screen name="loading" label="Checking the shops">
      <div className="sky"><h1>Checking<br />the shops...</h1></div>
      <svg className="street" aria-hidden="true" viewBox="0 0 1170 320" fill="none">
        <ShopFront id="shengsiong" x={57} />
        <ShopFront id="giant" x={447} />
        <ShopFront id="coldstorage" x={837} />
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
