import { useState, type ReactNode } from 'react';
import { dollars } from '../savings';

const TOP = 170;
const FOOT = 600;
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
function Poke({ children }: { children: ReactNode }) {
  const [pokes, setPokes] = useState(0);
  return (
    <g key={pokes} className={pokes ? 'hop' : undefined} onClick={() => setPokes(n => n + 1)}>
      {children}
    </g>
  );
}

/** One proud receipt, for when nothing was cheaper. */
export function ProudReceipt({ paid }: { paid: number }) {
  const x = 120;
  return (
    <svg role="img" aria-label={`A happy receipt. You paid ${dollars(paid)}.`} viewBox="0 170 390 478" preserveAspectRatio="xMidYMax meet" fill="none">
      <Shadow x={x} />
      <Poke>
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
