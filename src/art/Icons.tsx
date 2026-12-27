/** The little coin jar. An empty one has no coins in it and none dropping in. */
export function JarIcon({ empty }: { empty: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" fill="none">
      {!empty && (
        <>
          <circle cx="66" cy="6" r="9" fill="#FFD34E" />
          <circle cx="66" cy="6" r="4.5" fill="#FFE99A" />
        </>
      )}
      <rect x="14" y="28" width="72" height="68" rx="20" fill="#fff" />
      {!empty && <path d="M14 58Q32 50 50 58T86 58V76Q86 96 66 96H34Q14 96 14 76Z" fill="#FFD34E" />}
      <rect x="18" y="15" width="48" height="13" rx="6.5" fill="#4A1030" transform="rotate(-10 42 22)" />
      <circle cx="37" cy="62" r="4.2" fill="#4A1030" />
      <circle cx="63" cy="62" r="4.2" fill="#4A1030" />
      <path d="M41 72Q50 86 59 72Z" fill="#4A1030" />
      <circle cx="27" cy="71" r="4.5" fill="#FF9D6B" />
      <circle cx="73" cy="71" r="4.5" fill="#FF9D6B" />
    </svg>
  );
}

/** One coin, as in the big jar. */
export const CoinIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 34 34" fill="none">
    <circle cx="17" cy="17" r="16" fill="#FFD34E" stroke="#F2B63B" strokeWidth="2" />
    <circle cx="17" cy="17" r="8.5" stroke="#F2B63B" strokeWidth="3.5" />
  </svg>
);

const icon = {
  'aria-hidden': true,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: '#4A1030',
  strokeWidth: 3,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

export const BackIcon = () => <svg {...icon}><path d="M15 5l-7 7 7 7" /></svg>;
export const CrossIcon = () => <svg {...icon}><path d="M6 6L18 18M18 6L6 18" /></svg>;
export const PlusIcon = () => <svg {...icon}><path d="M12 5v14M5 12h14" /></svg>;
export const DownIcon = () => <svg {...icon}><path d="M5 9l7 7 7-7" /></svg>;
export const ReceiptIcon = () => <svg {...icon} strokeWidth={2.4}><path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM10 8h4M10 12h4" /></svg>;
export const ShopIcon = () => (
  <svg {...icon} strokeWidth={2.4}>
    <path d="M4 9l1.5-5h13l1.5 5a2.67 2.67 0 0 1-5.33 0 2.67 2.67 0 0 1-5.34 0A2.67 2.67 0 0 1 4 9zM6 12.5V20h12v-7.5" />
  </svg>
);
