import { shop, SHOPS, type ShopId } from '../data';
import { start, twoLines, useLetters, widthOf } from '../names';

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
  const linesAt = (size: number) => {
    const measure = widthOf(size, 600);
    if (measure(name) <= PAPER) return [name];
    const lines = twoLines(name, PAPER, PAPER, measure);
    if (lines.join(' ') === name) return lines;
    // The start of a shop's name says the most
    const words = name.split(' ');
    let count = 1;
    while (measure(words.slice(0, count + 1).join(' ')) <= PAPER) count++;
    return [words.slice(0, count), words.slice(count)].map(line => start(line.join(' '), PAPER, measure)).filter(Boolean);
  };
  const size = LETTERS.find(size => linesAt(size).join(' ') === name) ?? LETTERS.at(-1)!;
  return <span className="from" style={{ fontSize: `calc(${size} * var(--u))` }}><span>{linesAt(size).map((line, i) => <span key={i}>{line} </span>)}</span></span>;
}
