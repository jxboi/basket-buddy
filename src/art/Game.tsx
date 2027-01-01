import { useId, type ReactNode } from 'react';
import type { GameId, PictureId } from '../data';
import { BasketPart, drawingOf } from './Grocery';

/** A grocery with its middle at x and y. */
const Put = ({ id, x, y, wide, turn = 0 }: { id: PictureId; x: number; y: number; wide: number; turn?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${wide / 120}) translate(-60 -80)`}>{drawingOf(id)}</g>
);

const ART: Record<GameId, { ground: string; scene: ReactNode }> = {
  catch: {
    ground: '#BFE6F5',
    scene: (
      <>
        <g transform="translate(50 92) scale(.2) translate(-170 -408)"><BasketPart part="back" /></g>
        <Put id="oranges" x={52} y={28} wide={38} turn={10} />
        <g transform="translate(50 92) scale(.2) translate(-170 -408)"><BasketPart part="front" /></g>
      </>
    ),
  },
  tower: {
    ground: '#C9B5F5',
    scene: (
      <>
        <Put id="cans" x={48} y={82} wide={42} />
        <Put id="tofu" x={53} y={50} wide={40} />
        <Put id="drinks" x={48} y={24} wide={40} turn={-5} />
      </>
    ),
  },
  chop: {
    ground: '#FFE9A8',
    scene: (
      <>
        <g transform="rotate(-24 50 54)">
          <path d="M22 47A28 28 0 0 1 78 47Z" fill="#F58222" />
          <ellipse cx="50" cy="47" rx="28" ry="5" fill="#FFD08A" />
          <path d="M22 62A28 28 0 0 0 78 62Z" fill="#F58222" />
          <ellipse cx="50" cy="62" rx="28" ry="6" fill="#FFD08A" />
          <path d="M8 54.5L92 51.5V57.5Z" fill="#FFFFFF" stroke="#4A1030" strokeWidth="1.5" strokeLinejoin="round" />
        </g>
      </>
    ),
  },
  durians: {
    ground: '#BFE8CF',
    scene: (
      <>
        <Put id="durian" x={65} y={47} wide={42} turn={10} />
        <g strokeWidth="8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M34 76Q47 70 47 52" stroke="#8A4B2A" />
          <path d="M21 54L47 54" stroke="#F2455B" strokeWidth="4" />
          <path d="M34 110V76Q21 70 21 52" stroke="#B5723F" />
        </g>
      </>
    ),
  },
};

/** What a game looks like on the coin jar page. It is square, and the animals are round. */
export function GameIcon({ id }: { id: GameId }) {
  const clip = useId();
  const { ground, scene } = ART[id];
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" fill="none">
      <clipPath id={clip}><rect x="2" y="6" width="96" height="94" rx="24" /></clipPath>
      <rect x="2" y="6" width="96" height="94" rx="24" fill={ground} />
      <g clipPath={`url(#${clip})`}>{scene}</g>
    </svg>
  );
}
