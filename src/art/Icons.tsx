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

/** An outline, or red with a white edge once it is liked. */
export const Heart = ({ liked = false, className }: { liked?: boolean; className?: string }) => (
  <svg className={className} aria-hidden="true" viewBox="0 0 24 24">
    <path
      d="M12 20.5C5 15.8 2.5 12.2 2.5 8.6A5 5 0 0 1 12 6.4A5 5 0 0 1 21.5 8.6C21.5 12.2 19 15.8 12 20.5Z"
      fill={liked ? '#F2455B' : '#FFD34E'} stroke={liked ? '#FFFFFF' : '#A87430'} strokeWidth="2.6" strokeLinejoin="round"
    />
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
export const AlbumIcon = () => <svg {...icon} strokeWidth={2.2}><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="8.5" cy="9.5" r="1.5" /><path d="M4 18l5-5 3 3 4-4 5 5" /></svg>;
export const ReceiptIcon = () => <svg {...icon} strokeWidth={2.4}><path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM10 8h4M10 12h4" /></svg>;
export const ShopIcon = ({ minus = false }: { minus?: boolean }) => (
  <svg {...icon} strokeWidth={2.4}>
    <path d="M4 9l1.5-5h13l1.5 5a2.67 2.67 0 0 1-5.33 0 2.67 2.67 0 0 1-5.34 0A2.67 2.67 0 0 1 4 9zM6 12.5V20h12v-7.5" />
    {minus && <path d="M10 16h4" />}
  </svg>
);
export const PencilIcon = () => <svg {...icon} strokeWidth={2.4}><path d="M4 20l1-4.6L15.6 4.8a2.2 2.2 0 0 1 3.1 0l.5.5a2.2 2.2 0 0 1 0 3.1L8.6 19zM13.2 7.2l3.6 3.6" /></svg>;
export const PawIcon = () => (
  <svg {...icon} strokeWidth={2.4}>
    <path d="M12 13c-3 0-5.5 2.5-5.5 5 0 1.7 1.3 2.5 2.8 2.2 1.8-.4 3.6-.4 5.4 0 1.5.3 2.8-.5 2.8-2.2 0-2.5-2.5-5-5.5-5zM5 9.5v1.5M9.5 5v2M14.5 5v2M19 9.5v1.5" />
  </svg>
);
export const SignInIcon = () => <svg {...icon} strokeWidth={2.4}><path d="M14 4h5v16h-5M10 8l4 4-4 4M14 12H5" /></svg>;
export const SignOutIcon = () => <svg {...icon} strokeWidth={2.4}><path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H10" /></svg>;
/** Red only for deleting an account. */
export const BinIcon = ({ red = false }: { red?: boolean }) => <svg {...icon} strokeWidth={2.4} {...(red && { stroke: '#C2263D' })}><path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13" /></svg>;
