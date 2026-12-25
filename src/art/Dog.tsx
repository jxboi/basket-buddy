import { useId } from 'react';

/** The shopper's dog with a receipt in his mouth. */
export function Dog({ ring = false }: { ring?: boolean }) {
  const clip = useId();
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" fill="none">
      <clipPath id={clip}><path d="M4 54A46 46 0 0 0 96 54V-20H4Z" /></clipPath>
      <circle cx="50" cy="54" r="46" fill="#8ED8F0" {...(ring && { stroke: '#FFFFFF', strokeWidth: 7 })} />
      <g clipPath={`url(#${clip})`}>
        <ellipse cx="50" cy="102" rx="31" ry="24" fill="#C97B45" />
        <g className="tilt">
          <path d="M66 32Q70 0 86 3Q98 14 80 46Z" fill="#7A4322" />
          <ellipse cx="50" cy="50" rx="29" ry="27" fill="#D98A52" />
          <path d="M33 27Q8 16 8 42Q9 62 24 58Q30 44 33 27Z" fill="#7A4322" />
          <ellipse cx="62" cy="45" rx="11" ry="13" fill="#FFF4DA" />
          <ellipse cx="50" cy="62" rx="18" ry="13" fill="#FFF4DA" />
          <circle cx="38" cy="45" r="4.4" fill="#4A1030" />
          <circle cx="62" cy="45" r="4.4" fill="#4A1030" />
          <circle cx="39.6" cy="43.4" r="1.5" fill="#fff" />
          <circle cx="63.6" cy="43.4" r="1.5" fill="#fff" />
          <ellipse cx="50" cy="55" rx="6" ry="4.4" fill="#4A1030" />
          <path d="M34 68L66 66L69 94L63 91L58 95L52 91L46 96L41 92L35 95Z" fill="#fff" />
          <path d="M41 76L56 75M41 83L52 82" stroke="#FF9DB9" strokeWidth="3" strokeLinecap="round" />
          <path d="M32 66Q41 74 50 65Q59 74 68 64" stroke="#4A1030" strokeWidth="3" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  );
}
