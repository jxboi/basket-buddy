import { useId, type ReactNode } from 'react';
import type { AnimalId } from '../data';

const ART: Record<AnimalId, { ground: string; body: string; head: ReactNode }> = {
  dog: {
    ground: '#8ED8F0', body: '#C97B45',
    head: (
      <>
        <path d="M66 32Q70 0 86 3Q98 14 80 46Z" fill="#7A4322" />
        <ellipse cx="50" cy="50" rx="29" ry="27" fill="#D98A52" />
        <path d="M33 27Q8 16 8 42Q9 62 24 58Q30 44 33 27Z" fill="#7A4322" />
        <ellipse cx="62" cy="45" rx="11" ry="13" fill="#FFF4DA" />
        <ellipse cx="50" cy="62" rx="18" ry="13" fill="#FFF4DA" />
        <circle cx="38" cy="45" r="4.4" fill="#4A1030" />
        <circle cx="39.6" cy="43.4" r="1.5" fill="#fff" />
        <circle cx="62" cy="45" r="4.4" fill="#4A1030" />
        <circle cx="63.6" cy="43.4" r="1.5" fill="#fff" />
        <ellipse cx="50" cy="55" rx="6" ry="4.4" fill="#4A1030" />
      </>
    ),
  },
  cat: {
    ground: '#C9B5F5', body: '#E88F3A',
    head: (
      <>
        <path d="M22 44L20 8Q22 4 27 7L48 25Z" fill="#F2A24B" />
        <path d="M78 44L80 8Q78 4 73 7L52 25Z" fill="#F2A24B" />
        <path d="M27 32L26 15L38 25Z" fill="#FFC2D4" />
        <path d="M73 32L74 15L62 25Z" fill="#FFC2D4" />
        <ellipse cx="50" cy="50" rx="30" ry="27" fill="#F2A24B" />
        <path d="M50 24V35M40 26L42 34M60 26L58 34" stroke="#C9702A" strokeWidth="4.5" strokeLinecap="round" />
        <ellipse cx="50" cy="62" rx="18" ry="13" fill="#FFF4DA" />
        <circle cx="38" cy="45" r="4.4" fill="#4A1030" />
        <circle cx="39.6" cy="43.4" r="1.5" fill="#fff" />
        <circle cx="62" cy="45" r="4.4" fill="#4A1030" />
        <circle cx="63.6" cy="43.4" r="1.5" fill="#fff" />
        <ellipse cx="50" cy="55" rx="4.6" ry="3.6" fill="#E8674F" />
        <path d="M24 57L10 54M24 63L11 66M76 57L90 54M76 63L89 66" stroke="#C9702A" strokeWidth="2.5" strokeLinecap="round" />
      </>
    ),
  },
  rabbit: {
    ground: '#8FDDB4', body: '#E9DDD2',
    head: (
      <>
        <g transform="rotate(-10 36 26)"><ellipse cx="36" cy="6" rx="9.5" ry="25" fill="#FFFFFF" /><ellipse cx="36" cy="8" rx="4.5" ry="17" fill="#FFC2D4" /></g>
        <g transform="rotate(14 64 26)"><ellipse cx="64" cy="6" rx="9.5" ry="25" fill="#FFFFFF" /><ellipse cx="64" cy="8" rx="4.5" ry="17" fill="#FFC2D4" /></g>
        <ellipse cx="50" cy="50" rx="29" ry="26" fill="#FFFFFF" />
        <ellipse cx="30" cy="56" rx="6" ry="4" fill="#FFC2D4" />
        <ellipse cx="70" cy="56" rx="6" ry="4" fill="#FFC2D4" />
        <circle cx="38" cy="45" r="4.4" fill="#4A1030" />
        <circle cx="39.6" cy="43.4" r="1.5" fill="#fff" />
        <circle cx="62" cy="45" r="4.4" fill="#4A1030" />
        <circle cx="63.6" cy="43.4" r="1.5" fill="#fff" />
        <ellipse cx="50" cy="55" rx="4.6" ry="3.6" fill="#F2718C" />
      </>
    ),
  },
  otter: {
    ground: '#FFD34E', body: '#7E5238',
    head: (
      <>
        <ellipse cx="24" cy="32" rx="8" ry="8" fill="#7E5238" />
        <ellipse cx="76" cy="32" rx="8" ry="8" fill="#7E5238" />
        <ellipse cx="24" cy="32" rx="4" ry="4" fill="#C99A74" />
        <ellipse cx="76" cy="32" rx="4" ry="4" fill="#C99A74" />
        <ellipse cx="50" cy="49" rx="31" ry="26" fill="#96654A" />
        <ellipse cx="50" cy="61" rx="24" ry="15" fill="#F3DCC0" />
        <circle cx="36" cy="43" r="4.4" fill="#4A1030" />
        <circle cx="37.6" cy="41.4" r="1.5" fill="#fff" />
        <circle cx="64" cy="43" r="4.4" fill="#4A1030" />
        <circle cx="65.6" cy="41.4" r="1.5" fill="#fff" />
        <ellipse cx="50" cy="53" rx="8" ry="5.4" fill="#4A1030" />
        <path d="M24 57L10 54M24 63L11 66M76 57L90 54M76 63L89 66" stroke="#7E5238" strokeWidth="2.5" strokeLinecap="round" />
      </>
    ),
  },
  panda: {
    ground: '#FF9D6B', body: '#3E3440',
    head: (
      <>
        <ellipse cx="25" cy="27" rx="11" ry="11" fill="#3E3440" />
        <ellipse cx="75" cy="27" rx="11" ry="11" fill="#3E3440" />
        <ellipse cx="50" cy="50" rx="30" ry="27" fill="#FFFFFF" />
        <ellipse cx="37" cy="46" rx="9" ry="11" fill="#3E3440" transform="rotate(22 37 46)" />
        <ellipse cx="63" cy="46" rx="9" ry="11" fill="#3E3440" transform="rotate(-22 63 46)" />
        <circle cx="38" cy="45" r="4" fill="#fff" />
        <circle cx="38.6" cy="45.5" r="2.5" fill="#4A1030" />
        <circle cx="62" cy="45" r="4" fill="#fff" />
        <circle cx="62.6" cy="45.5" r="2.5" fill="#4A1030" />
        <ellipse cx="50" cy="55" rx="6" ry="4.4" fill="#4A1030" />
      </>
    ),
  },
  penguin: {
    ground: '#5FC4C0', body: '#3B4A78',
    head: (
      <>
        <ellipse cx="50" cy="48" rx="31" ry="29" fill="#3B4A78" />
        <path d="M50 40C46 28 26 28 25 47C24 66 38 76 50 76C62 76 76 66 75 47C74 28 54 28 50 40Z" fill="#FFFFFF" />
        <circle cx="38" cy="47" r="4.4" fill="#4A1030" />
        <circle cx="39.6" cy="45.4" r="1.5" fill="#fff" />
        <circle cx="62" cy="47" r="4.4" fill="#4A1030" />
        <circle cx="63.6" cy="45.4" r="1.5" fill="#fff" />
        <ellipse cx="30" cy="57" rx="5" ry="3.5" fill="#FFC2D4" />
        <ellipse cx="70" cy="57" rx="5" ry="3.5" fill="#FFC2D4" />
        <path d="M40 56Q50 49 60 56Q50 70 40 56Z" fill="#F2A23C" />
      </>
    ),
  },
};

/** An animal with a receipt in its mouth. `still` is for a page with many of them. */
export function Animal({ id, still = false }: { id: AnimalId; still?: boolean }) {
  const clip = useId();
  const { ground, body, head } = ART[id];
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" fill="none">
      <clipPath id={clip}><path d="M4 54A46 46 0 0 0 96 54V-30H4Z" /></clipPath>
      <circle cx="50" cy="54" r="46" fill={ground} />
      <g clipPath={`url(#${clip})`}>
        <ellipse cx="50" cy="102" rx="31" ry="24" fill={body} />
        <g className={still ? undefined : 'tilt'}>
          {head}
          <path d="M34 68L66 66L69 94L63 91L58 95L52 91L46 96L41 92L35 95Z" fill="#fff" />
          <path d="M41 76L56 75M41 83L52 82" stroke="#FF9DB9" strokeWidth="3" strokeLinecap="round" />
          {/* The penguin holds it in its beak */}
          {id !== 'penguin' && <path d="M32 66Q41 74 50 65Q59 74 68 64" stroke="#4A1030" strokeWidth="3" strokeLinecap="round" />}
        </g>
      </g>
    </svg>
  );
}
