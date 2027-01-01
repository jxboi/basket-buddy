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
