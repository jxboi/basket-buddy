import { useState, type ReactNode } from 'react';
import { dollars, less } from '../savings';

const TOP = 170;
const FOOT = 600;
const FULL = FOOT - TOP;
const LINES = [74, 66, 80, 72, 64];

/** A receipt with legs, 150 wide. `top` decides how tall it is. */
function Standing({ x, top, fill, ink, children }: { x: number; top: number; fill: string; ink: string; children: ReactNode }) {
  const teeth = Array.from({ length: 10 }, (_, i) => `L${x + 135 - i * 15} ${i % 2 ? FOOT : FOOT - 10}`).join('');
  return (
    <>
      <path d={`M${x + 54} 590V624M${x + 98} 590V624`} stroke="#4A1030" strokeWidth="10" strokeLinecap="round" />
      <path d={`M${x + 44} 638Q${x + 44} 624 ${x + 56} 624Q${x + 72} 626 ${x + 72} 638ZM${x + 88} 638Q${x + 88} 624 ${x + 100} 624Q${x + 116} 626 ${x + 116} 638Z`} fill="#F2455B" />
      <path className="paper" d={`M${x + 10} ${top}H${x + 140}Q${x + 150} ${top} ${x + 150} ${top + 10}V${FOOT}${teeth}V${top + 10}Q${x} ${top} ${x + 10} ${top}Z`} fill={fill} />
      {children}
      {LINES.map((w, i) => (
        <path key={i} d={`M${x + 24} ${470 + i * 24}h${w}M${x + 112} ${470 + i * 24}h14`} stroke={ink} strokeWidth="7" strokeLinecap="round" />
      ))}
    </>
  );
}

const Shadow = ({ x }: { x: number }) => <ellipse cx={x + 75} cy="640" rx="58" ry="7" fill="#4A1030" opacity=".15" />;

function Says({ x, top, label, value }: { x: number; top: number; label: string; value: number }) {
  return (
    <g textAnchor="middle" fill="#4A1030">
      <text x={x + 75} y={top + 46} fontSize="22" fontWeight="500">{label}</text>
      <text x={x + 75} y={top + 88} fontSize="38" fontWeight="700">{dollars(value)}</text>
    </g>
  );
}

function Eyes({ x, y }: { x: number; y: number }) {
  return (
    <g fill="#4A1030">
      <ellipse cx={x + 54} cy={y} rx="8" ry="11" />
      <ellipse cx={x + 96} cy={y} rx="8" ry="11" />
      <circle cx={x + 56.5} cy={y - 4} r="3.2" fill="#FFFFFF" />
      <circle cx={x + 98.5} cy={y - 4} r="3.2" fill="#FFFFFF" />
    </g>
  );
}

/** Hops when poked. */
function Poke({ onPoke, className = '', children }: { onPoke?: () => void; className?: string; children: ReactNode }) {
  const [pokes, setPokes] = useState(0);
  return (
    <g key={pokes} className={pokes ? 'hop' : className} onClick={() => { setPokes(n => n + 1); onPoke?.(); }}>
      {children}
    </g>
  );
}

/** Paid next to could pay, drawn true to scale so the gap is the real saving. */
export function TwoReceipts({ paid, couldPay, onOpen }: { paid: number; couldPay: number; onOpen(): void }) {
  const top = FOOT - (FULL * couldPay) / paid;
  const gap = top - TOP;
  // A small saving leaves too little room for the number inside the gap, so it shrinks a little, or sits on top
  const fits = gap >= 36;
  const size = !fits || gap >= 44 ? 25 : gap < 38 ? 20 : 21;
  const box = Math.max(0, gap - 9);
  return (
    <svg role="img" aria-label={`You paid ${dollars(paid)}. You could pay ${dollars(couldPay)}.`} viewBox="0 170 390 478" preserveAspectRatio="xMidYMax meet" fill="none">
      <rect x="214" y={TOP + 2} width="142" height={box} rx={Math.min(12, box / 2)} stroke="#4A1030" strokeWidth="3" strokeDasharray="7 7" />
      <text x="285" y={fits ? TOP + 2 + box / 2 + size * 0.34 : TOP - 10} textAnchor="middle" fill="#4A1030" fontSize={size} fontWeight="700">{less(paid - couldPay)}</text>
      <Shadow x={34} />
      <Shadow x={210} />
      <Poke>
        <Standing x={34} top={TOP} fill="#FFFFFF" ink="#F3B7C9">
          <Says x={34} top={TOP} label="You paid" value={paid} />
          <Eyes x={34} y={TOP + 142} />
          <path d="M99 338Q109 330 119 338" stroke="#4A1030" strokeWidth="5" strokeLinecap="round" />
        </Standing>
      </Poke>
      <g className="arrive" onClick={onOpen} style={{ cursor: 'pointer' }}>
        <Standing x={210} top={top} fill="#FFD34E" ink="#F2B63B">
          <Says x={210} top={top} label="Could pay" value={couldPay} />
          <Eyes x={210} y={top + 142} />
          <path d={`M272 ${top + 162}Q285 ${top + 167} 298 ${top + 162}Q297 ${top + 180} 285 ${top + 180}Q273 ${top + 180} 272 ${top + 162}Z`} fill="#4A1030" />
        </Standing>
      </g>
    </svg>
  );
}

/** One proud receipt, for when nothing was cheaper. */
export function ProudReceipt({ paid }: { paid: number }) {
  const x = 120;
  return (
    <svg role="img" aria-label={`A happy receipt. You paid ${dollars(paid)}.`} viewBox="0 170 390 478" preserveAspectRatio="xMidYMax meet" fill="none">
      <Shadow x={x} />
      <Poke className="arrive">
        <path d="M124 372C96 370 78 350 74 318M266 372C294 370 312 350 316 318" stroke="#4A1030" strokeWidth="10" strokeLinecap="round" />
        <Standing x={x} top={TOP} fill="#FFFFFF" ink="#F3B7C9">
          <Says x={x} top={TOP} label="You paid" value={paid} />
          <Eyes x={x} y={TOP + 142} />
          <path d="M179 332Q195 338 211 332Q210 354 195 354Q180 354 179 332Z" fill="#4A1030" />
        </Standing>
      </Poke>
    </svg>
  );
}

/** A receipt pegged to a line, waving. The line runs on past both sides of the phone. */
export function HangingReceipt({ from, day }: { from: string; day: string }) {
  const teeth = Array.from({ length: 12 }, (_, i) => `L${210 - i * 15} ${i % 2 ? 330 : 320}`).join('');
  return (
    <svg aria-hidden="true" viewBox="0 0 270 392" fill="none">
      <path d="M-265 -44.7Q135 112.7 535 -44.7" stroke="#4A1030" strokeWidth="5" strokeLinecap="round" />
      <g className="swing">
        <path d="M111 322V366M159 322V366" stroke="#4A1030" strokeWidth="10" strokeLinecap="round" />
        <path d="M101 380Q101 366 113 366Q129 368 129 380ZM149 380Q149 366 161 366Q177 368 177 380Z" fill="#F2455B" />
        <path d="M46 212C24 218 14 236 16 262" stroke="#4A1030" strokeWidth="10" strokeLinecap="round" />
        <g transform="translate(224 212)">
          <path className="wave" d="M0 0C20 0 34 -18 36 -48" stroke="#4A1030" strokeWidth="10" strokeLinecap="round" />
        </g>
        <path d={`M55 40H215Q225 40 225 50V330${teeth}V50Q45 40 55 40Z`} fill="#FFFFFF" />
        <rect x="123" y="14" width="24" height="48" rx="8" fill="#F2455B" />
        <g textAnchor="middle" fill="#4A1030">
          <text x="135" y="96" fontSize="23" fontWeight="600">{from}</text>
          <text x="135" y="124" fontSize="20" fontWeight="500">{day}</text>
        </g>
        <Eyes x={60} y={168} />
        <path d="M119 188Q135 194 151 188Q150 210 135 210Q120 210 119 188Z" fill="#4A1030" />
        {[70, 82, 64].map((w, i) => (
          <path key={w} d={`M69 ${240 + i * 25}h${w}M183 ${240 + i * 25}h18`} stroke="#F3B7C9" strokeWidth="7" strokeLinecap="round" />
        ))}
      </g>
    </svg>
  );
}
