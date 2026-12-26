import { useEffect, useState } from 'react';
import { calm } from '../motion';
import { go } from '../router';
import { coinsFor } from '../savings';
import { earn, getState, mustAsk, tripReceipt, update, useApp } from '../store';
import { MainButton, Screen } from './Screen';

// Where each piece lands: left, top, turn. They all burst out of the jar at 188, 385.
const CONFETTI: [number, number, number][] = [
  [19, 257, 20], [51, 295, -30], [23, 347, 45], [57, 401, 10], [17, 451, -20], [39, 515, 35], [21, 585, 0], [349, 253, -15],
  [319, 299, 30], [353, 355, 60], [327, 409, -40], [357, 465, 15], [333, 523, -10], [351, 587, 40], [81, 245, 50], [293, 243, -50],
];
const COLOURS = ['#FFD34E', '#4C7DE0', '#8FDDB4', '#FFFFFF', '#F2455B', '#FF9D6B'];

const Coin = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <>
    <circle cx={x} cy={y} r={r} fill="#FFD34E" />
    <circle cx={x} cy={y} r={r * 0.62} stroke="#F2B63B" strokeWidth={r * 0.2} />
  </>
);

export function Coins() {
  const coins = coinsFor(tripReceipt(useApp()));
  const [n, setN] = useState(() => (calm() ? coins : 0));
  useEffect(() => update(earn), []);
  useEffect(() => {
    if (n >= coins) return;
    const timer = setTimeout(() => setN(n + 1), 55);
    return () => clearTimeout(timer);
  }, [n, coins]);
  return (
    <Screen name="coins floor" label="Your coins">
      <h1 aria-label={`+${coins} coins`}>+{n} coins</h1>
      <svg role="img" aria-label="Coins falling into your jar" viewBox="0 230 390 450" fill="none">
        {CONFETTI.map(([x, y, turn], i) => (
          <g key={i} className="confetti" style={{ '--dx': `${188 - x}px`, '--dy': `${385 - y}px` } as React.CSSProperties}>
            {i % 3 ? (
              <rect x={x} y={y} width="14" height="9" rx="3" fill={COLOURS[i % 6]} transform={`rotate(${turn} ${x + 7} ${y + 4.5})`} />
            ) : (
              <circle cx={x + 5.5} cy={y + 5.5} r="5.5" fill={COLOURS[i % 6]} />
            )}
          </g>
        ))}
        <g transform="translate(66 376) scale(1.075)">
          <g className="jig">
            <ellipse cx="120" cy="272" rx="92" ry="9" fill="#4A1030" opacity=".15" />
            <rect x="44" y="40" width="152" height="26" rx="13" fill="#D6E9F2" />
            <g className="fall"><Coin x={106} y={0} r={24} /></g>
            <g className="fall"><Coin x={144} y={-44} r={24} /></g>
            <g className="fall"><Coin x={98} y={-82} r={24} /></g>
            <rect x="20" y="54" width="200" height="214" rx="54" fill="#FFFFFF" />
            <clipPath id="in-jar"><rect x="30" y="64" width="180" height="194" rx="45" /></clipPath>
            <g clipPath="url(#in-jar)">
              {[44, 82, 120, 158, 196].map((x, i) => <Coin key={x} x={x} y={i % 2 ? 170 : 177} r={22} />)}
              <rect x="20" y="180" width="200" height="90" fill="#FFD34E" />
            </g>
            <ellipse cx="90" cy="206" rx="8.5" ry="11.5" fill="#4A1030" />
            <ellipse cx="150" cy="206" rx="8.5" ry="11.5" fill="#4A1030" />
            <circle cx="92.5" cy="201.5" r="3.3" fill="#FFFFFF" />
            <circle cx="152.5" cy="201.5" r="3.3" fill="#FFFFFF" />
            <path d="M105 220Q120 226 135 220Q134 240 120 240Q106 240 105 220Z" fill="#4A1030" />
          </g>
        </g>
      </svg>
      <MainButton onClick={() => go(mustAsk(getState()) ? 'question' : 'savings')}>See my savings</MainButton>
    </Screen>
  );
}
