import { SHOPS, type ShopId } from './data';
import { SLOTS, type Place } from './store';

// The profile map, in design pixels with 0,0 at the top left of the grass

export interface Size {
  w: number;
  h: number;
}
export type Spots = Partial<Record<ShopId, Place>>;
type Point = [number, number];
type Curve = [Point, Point, Point, Point];

/** With room for a name on two lines. */
export const SHOP = { w: 112, h: 140 };
/** Places are kept as a share of the map without a shop of this height, which was before names had two lines. So nobody's shops move. */
const KEPT = 126;
/** The corner at the bottom right that belongs to the plus button, with a little air. */
const PLUS = 88;
/** Closer than this in both directions and two shops would touch. */
const APART = { x: 114, y: 142 };

const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));

const room = ({ w, h }: Size) => ({ left: 8, right: w - SHOP.w - 8, top: 56, bottom: h - KEPT - 4 });
/** A shop may stand in here, name and all. */
const limits = (size: Size) => ({ ...room(size), bottom: size.h - SHOP.h - 4 });

export function inside(p: Place, size: Size): Place {
  const r = limits(size);
  return { x: clamp(p.x, r.left, r.right), y: clamp(p.y, r.top, r.bottom) };
}

export function toShare(p: Place, size: Size): Place {
  const r = room(size);
  return { x: (p.x - r.left) / (r.right - r.left), y: (p.y - r.top) / (r.bottom - r.top) };
}

export function fromShare(p: Place, size: Size): Place {
  const r = room(size);
  return inside({ x: r.left + p.x * (r.right - r.left), y: r.top + p.y * (r.bottom - r.top) }, size);
}

/** A shop further right and further down than this would cover the plus button. */
const corner = ({ w, h }: Size): Place => ({ x: w - PLUS - SHOP.w, y: h - PLUS - SHOP.h });

/** Where a shop is when it has shrunk into the plus button: their middles meet. */
export const plusSpot = ({ w, h }: Size): Place => ({ x: w - 52 - SHOP.w / 2, y: h - 56 - SHOP.h / 2 });

/** Covers no other shop and not the plus button. */
export const isFree = (p: Place, others: Place[], size: Size) =>
  (p.x <= corner(size).x || p.y <= corner(size).y) &&
  others.every(o => Math.abs(o.x - p.x) >= APART.x - 0.01 || Math.abs(o.y - p.y) >= APART.y - 0.01);

/** The nearest place that covers nothing, or null when the map is full. */
export function settle(p: Place, others: Place[], size: Size): Place | null {
  const r = limits(size);
  const want = inside(p, size);
  // The nearest free place is always level with an edge of the map, of another shop or of the plus button
  const xs = [want.x, r.left, r.right, corner(size).x, ...others.flatMap(o => [o.x - APART.x, o.x + APART.x])];
  const ys = [want.y, r.top, r.bottom, corner(size).y, ...others.flatMap(o => [o.y - APART.y, o.y + APART.y])];
  let best: Place | null = null;
  let near = Infinity;
  for (const x of xs) {
    for (const y of ys) {
      const far = Math.hypot(x - want.x, y - want.y);
      const fits = x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
      if (far < near && fits && isFree({ x, y }, others, size)) {
        best = { x, y };
        near = far;
      }
    }
  }
  return best;
}

/**
 * One press of an arrow key: a small step, or a shorter one when a shop is close.
 * With hardly any room it jumps past the shop in the way, or goes round it.
 */
export function nudge(from: Place, dx: number, dy: number, others: Place[], size: Size): Place {
  const full = Math.hypot(dx, dy);
  const step = (shortest: number): Place | null => {
    for (let far = full; far >= shortest; far--) {
      const next = inside({ x: from.x + (dx * far) / full, y: from.y + (dy * far) / full }, size);
      if (Math.hypot(next.x - from.x, next.y - from.y) >= 1 && isFree(next, others, size)) return next;
    }
    return null;
  };
  const near = step(full / 2);
  if (near) return near;
  let far = from;
  for (;;) {
    const next = inside({ x: far.x + dx, y: far.y + dy }, size);
    if (next.x === far.x && next.y === far.y) break;
    if (isFree(next, others, size)) return next;
    far = next;
  }
  const little = step(1);
  if (little) return little;
  const round = settle(far, others, size);
  return round && (round.x - from.x) * dx + (round.y - from.y) * dy > 0 ? round : from;
}

/**
 * Kept places drawn on this phone. The first in `map` have the first say: a later one
 * moves if it would cover something. A shop with no place yet takes the first free slot.
 */
export function spotsFor(map: readonly ShopId[], places: Spots, size: Size): Spots {
  const known = map.filter(id => places[id]);
  const order = [...known, ...map.filter(id => !places[id])];
  const slots = SLOTS.map(slot => fromShare(slot, size));
  const spots: Spots = {};
  const done: Place[] = [];
  for (const id of order) {
    const place = places[id];
    const want = place ? fromShare(place, size) : (slots.find(slot => isFree(slot, done, size)) ?? slots[4]!);
    const spot = settle(want, done, size);
    if (!spot) return tidy(order, places, size);
    spots[id] = spot;
    done.push(spot);
  }
  return spots;
}

/** Shops can be dragged so that the grass between them is too small for one more. Then all of them line up again. */
function tidy(ids: ShopId[], places: Spots, size: Size): Spots {
  const byHeight = [...ids].sort((a, b) => (places[a]?.y ?? 1) - (places[b]?.y ?? 1));
  const done: Place[] = [];
  return Object.fromEntries(
    byHeight.map((id, i) => {
      const slot = fromShare(SLOTS[i]!, size);
      const spot = settle(slot, done, size) ?? slot;
      done.push(spot);
      return [id, spot];
    }),
  );
}

const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

function cut([a, b, c, d]: Curve, t: number): [Curve, Curve] {
  const ab = mix(a, b, t);
  const bc = mix(b, c, t);
  const cd = mix(c, d, t);
  const abc = mix(ab, bc, t);
  const bcd = mix(bc, cd, t);
  const middle = mix(abc, bcd, t);
  return [
    [a, ab, abc, middle],
    [middle, bcd, cd, d],
  ];
}

/**
 * The path through the shops in `spots`, from top to bottom. Known shops that are not
 * there only cut the curve somewhere without bending it, so the path always has the
 * same number of points and can glide to a shop that comes in.
 */
export function road(spots: Spots, places: Spots, { w, h }: Size): number[] {
  const stop = (p: Place): Point => [p.x + SHOP.w / 2, p.y + 76];
  const byHeight = (a: Point, b: Point) => a[1] - b[1];
  const stops = Object.values(spots as Record<string, Place>).map(stop).sort(byHeight);
  const away = SHOPS.filter(s => !spots[s.id]).slice(0, SHOPS.length - stops.length);
  const curves: Curve[] = [];
  let from: Point = [w - 90, 0];
  for (const to of [...stops, [w / 2, h + 100] as Point]) {
    const bend = Math.max(34, (to[1] - from[1]) / 2);
    curves.push([from, [from[0], from[1] + bend], [to[0], to[1] - bend], to]);
    from = to;
  }
  for (const [, y] of away.map(({ id }) => stop(fromShare(places[id] ?? SLOTS[4], { w, h })))) {
    const i = curves.findIndex(c => c[3][1] >= y);
    let low = 0;
    let high = 1;
    for (let k = 0; k < 20; k++) {
      const t = (low + high) / 2;
      if (cut(curves[i]!, t)[0][3][1] < y) low = t;
      else high = t;
    }
    curves.splice(i, 1, ...cut(curves[i]!, low));
  }
  return [...curves[0]![0], ...curves.flatMap(c => [...c[1], ...c[2], ...c[3]])];
}

export function roadPath(points: number[]): string {
  const [x, y, ...rest] = points.map(n => +n.toFixed(1));
  let d = `M${x} ${y! - 36}L${x} ${y}`;
  for (let i = 0; i < rest.length; i += 6) d += `C${rest.slice(i, i + 6).join(' ')}`;
  return d;
}
