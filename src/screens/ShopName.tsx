import { shop, SHOPS, type ShopId } from '../data';
import { fitName, placeName, start, useLetters, widthOf } from '../names';

const isKnown = (id: ShopId) => SHOPS.some(s => s.id === id);

/** "Giant, 17 Dec". When it does not fit, only the shop gets shorter. The room and the letters are in design pixels. */
export function ShopDay({ id, day, room, letters, weight }: { id: ShopId; day: string; room: number; letters: number; weight: number }) {
  useLetters();
  const { name } = shop(id);
  if (isKnown(id)) return <>{`${name}, ${day}`}</>;
  const fits = widthOf(letters, weight)(`${name}, ${day}`) <= room;
  // Smaller, so that more of the name stays
  const size = fits ? letters : Math.max(16, letters - 4);
  const measure = widthOf(size, weight);
  return <span style={{ fontSize: `calc(${size} * var(--u))` }}>{start(name, room - measure(`, ${day}`), measure)}, {day}</span>;
}

const PAPER = 66;
const LETTERS = [15, 13, 12];

/** The shop on a hanging receipt. The approved ones fit as they are. Another one gets smaller letters, and is shortened when that is not enough. */
export function PaperName({ id }: { id: ShopId }) {
  useLetters();
  const { name } = shop(id);
  if (isKnown(id)) return <span className="from">{name}</span>;
  const { size, lines } = fitName(name, PAPER, LETTERS, size => widthOf(size, 600));
  return <span className="from" style={{ fontSize: `calc(${size} * var(--u))` }}><Lines lines={lines} /></span>;
}

const Lines = ({ lines }: { lines: string[] }) => <span>{lines.map((line, i) => <span key={i}>{line} </span>)}</span>;

/** How a name is written: its letters on one line, smaller ones for a name that needs more, and the room for a line. */
const PLACES = {
  map: { one: 17, more: [15, 14, 13, 12], weight: 600, room: 112 },
  title: { one: 26, more: [22, 20, 18], weight: 700, room: 254 },
};

/** The shop on the map, and at the top of its receipts. A screen reader hears all of a name that is shortened. */
export function PlaceName({ id, on }: { id: ShopId; on: keyof typeof PLACES }) {
  useLetters();
  const { name } = shop(id);
  const { one, more, weight, room } = PLACES[on];
  const short = placeName(name);
  if (isKnown(id) || (short === name && widthOf(one, weight)(name) <= room)) return <span>{name}</span>;
  const { size, lines } = widthOf(one, weight)(short) <= room ? { size: one, lines: [short] } : fitName(short, room, more, size => widthOf(size, weight));
  const whole = lines.join(' ') === name;
  return (
    <>
      <span className="place" aria-hidden={!whole || undefined} style={{ fontSize: `calc(${size} * var(--u))` }}><Lines lines={lines} /></span>
      {!whole && <span className="spoken">{name}</span>}
    </>
  );
}
