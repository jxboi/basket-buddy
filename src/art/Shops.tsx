import { shop, type ShopId } from '../data';

const DOORS: Record<ShopId, string> = {
  fairprice: '#3F7FD6',
  shengsiong: '#F2A93B',
  giant: '#4DB583',
  coldstorage: '#E8703F',
  donki: '#8E6BD8',
};

/** A full-size shop front, 276 wide, for the street. */
export function ShopFront({ id, x }: { id: ShopId; x: number }) {
  const { name, colour } = shop(id);
  return (
    <g transform={`translate(${x} 0)`}>
      <rect x="12" y="70" width="252" height="250" rx="10" fill="#FFF6E6" />
      <rect x="0" y="46" width="276" height="74" rx="18" fill={colour} />
      <text x="138" y="93" textAnchor="middle" fill="#4A1030" fontSize="30" fontWeight="600">{name}</text>
      {Array.from({ length: 6 }, (_, i) => (
        <path key={i} d={`M${i * 46} 118h46v24a23 23 0 0 1-46 0Z`} fill={i % 2 ? '#FFFFFF' : colour} />
      ))}
      <rect x="34" y="190" width="104" height="80" rx="12" fill="#BFE6F5" />
      <path d="M164 320V206Q164 190 180 190H226Q242 190 242 206V320Z" fill={DOORS[id]} />
      <circle cx="178" cy="262" r="5" fill="#FFFFFF" />
    </g>
  );
}

/** A little shop for the map: awake and smiling, asleep, or surprised to be picked up. */
export function MapShop({ colour, awake, held }: { colour: string; awake: boolean; held: boolean }) {
  const roof = awake ? colour : '#F08DAB';
  return (
    <svg aria-hidden="true" viewBox="0 0 96 104" fill="none">
      <ellipse cx="48" cy="102" rx="30" ry="6" fill="#4A1030" opacity={held ? 0.18 : 0} />
      <g className="lift">
        <rect x="9" y="22" width="78" height="80" rx="8" fill={awake ? '#FFF6E6' : '#FFDDE7'} />
        <path d="M14 8H82Q88 8 89 14L92 35H4L7 14Q8 8 14 8Z" fill={roof} />
        {Array.from({ length: 5 }, (_, i) => (
          <path key={i} d={`M${4 + i * 17.6} 34h17.6v10a8.8 8.8 0 0 1-17.6 0Z`} fill={i % 2 ? '#FFFFFF' : roof} />
        ))}
        {awake || held ? (
          <>
            <ellipse cx="35" cy="70" rx="4.6" ry="6.2" fill="#4A1030" />
            <ellipse cx="61" cy="70" rx="4.6" ry="6.2" fill="#4A1030" />
            <circle cx="36.5" cy="67.5" r="1.8" fill="#FFFFFF" />
            <circle cx="62.5" cy="67.5" r="1.8" fill="#FFFFFF" />
            {held ? <ellipse cx="48" cy="85" rx="6" ry="7" fill="#4A1030" /> : <path d="M40 80Q48 93 56 80Z" fill="#4A1030" />}
          </>
        ) : (
          <path d="M29 71Q35 76 41 71M55 71Q61 76 67 71M44 84H52" stroke="#4A1030" strokeWidth="3.2" strokeLinecap="round" />
        )}
      </g>
    </svg>
  );
}
