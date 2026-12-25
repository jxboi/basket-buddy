import { SHOPS, type ShopId } from './data';
import type { Awake } from './savings';
import type { Place } from './store';

// The profile map, in design pixels with 0,0 at the top left of the grass

export interface Size {
  w: number;
  h: number;
}
export type Spots = Record<ShopId, Place>;
type Point = [number, number];
type Curve = [Point, Point, Point, Point];

export const SHOP = { w: 112, h: 126 };
export const DOG = 76;
/** Closer than this in both directions and two shops would touch. */
const APART = { x: 114, y: 128 };

const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));

const room = ({ w, h }: Size) => ({ left: 8, right: w - SHOP.w - 8, top: 58, bottom: h - SHOP.h - 6 });

export function inside(p: Place, size: Size): Place {
  const r = room(size);
  return { x: clamp(p.x, r.left, r.right), y: clamp(p.y, r.top, r.bottom) };
}

export function toShare(p: Place, size: Size): Place {
  const r = room(size);
  return { x: (p.x - r.left) / (r.right - r.left), y: (p.y - r.top) / (r.bottom - r.top) };
}

function fromShare(p: Place, size: Size): Place {
  const r = room(size);
  return inside({ x: r.left + p.x * (r.right - r.left), y: r.top + p.y * (r.bottom - r.top) }, size);
}

const isFree = (p: Place, others: Place[]) =>
  others.every(o => Math.abs(o.x - p.x) >= APART.x - 0.01 || Math.abs(o.y - p.y) >= APART.y - 0.01);

/** The nearest place that covers no other shop, or null when the map is full. */
export function settle(p: Place, others: Place[], size: Size): Place | null {
  const r = room(size);
  const want = inside(p, size);
  // The nearest free place is always level with an edge of the map or of another shop
  const xs = [want.x, r.left, r.right, ...others.flatMap(o => [o.x - APART.x, o.x + APART.x])];
  const ys = [want.y, r.top, r.bottom, ...others.flatMap(o => [o.y - APART.y, o.y + APART.y])];
  let best: Place | null = null;
  let near = Infinity;
  for (const x of xs) {
    for (const y of ys) {
      const far = Math.hypot(x - want.x, y - want.y);
      const fits = x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
      if (far < near && fits && isFree({ x, y }, others)) {
        best = { x, y };
        near = far;
      }
    }
  }
  return best;
}

/**
 * One press of an arrow key: a small step, a shorter one when a shop is close,
 * or a jump past a shop that is right in the way.
 */
export function nudge(from: Place, dx: number, dy: number, others: Place[], size: Size): Place {
  const full = Math.hypot(dx, dy);
  for (let far = full; far >= 1; far--) {
    const next = inside({ x: from.x + (dx * far) / full, y: from.y + (dy * far) / full }, size);
    if (Math.hypot(next.x - from.x, next.y - from.y) >= 1 && isFree(next, others)) return next;
  }
  let step = from;
  for (;;) {
    const next = inside({ x: step.x + dx, y: step.y + dy }, size);
    if (next.x === step.x && next.y === step.y) return from;
    if (isFree(next, others)) return next;
    step = next;
  }
}

/** Kept places drawn on this phone. A place from a bigger screen is moved if it would cover a shop. */
export function spotsFor(places: Spots, size: Size): Spots {
  const spots = {} as Spots;
  const done: Place[] = [];
  for (const { id } of SHOPS) {
    const want = fromShare(places[id], size);
    spots[id] = settle(want, done, size) ?? want;
    done.push(spots[id]);
  }
  return spots;
}

/** Where the dog stands next to a shop: on the side where he covers the least. */
export function beside(id: ShopId, spots: Spots, size: Size): Place {
  const p = spots[id];
  const right = { x: p.x + 100, y: p.y + 34 };
  const left = { x: p.x - 62, y: p.y + 34 };
  const covers = (d: Place) => {
    const off = Math.max(0, -d.x, d.x + DOG - size.w) * DOG;
    return SHOPS.filter(s => s.id !== id).reduce((sum, s) => {
      const o = spots[s.id];
      const w = Math.min(d.x + DOG, o.x + SHOP.w) - Math.max(d.x, o.x);
      const h = Math.min(d.y + DOG, o.y + SHOP.h) - Math.max(d.y, o.y);
      return sum + Math.max(0, w) * Math.max(0, h);
    }, off);
  };
  const [first, second] = p.x + SHOP.w / 2 < size.w / 2 ? [right, left] : [left, right];
  return dogInside(covers(second) < covers(first) ? second : first, size);
}

export const dogInside = (p: Place, { w, h }: Size): Place => ({ x: clamp(p.x, 4, w - DOG - 4), y: clamp(p.y, 4, h - DOG - 8) });
export const dogToShare = (p: Place, { w, h }: Size): Place => ({ x: p.x / w, y: p.y / h });
export const dogFromShare = (p: Place, size: Size): Place => dogInside({ x: p.x * size.w, y: p.y * size.h }, size);

/** The shop the dog was dropped on, or null for empty grass. */
export function shopUnder(dog: Place, spots: Spots): ShopId | null {
  const x = dog.x + DOG / 2;
  const y = dog.y + DOG / 2;
  let found: ShopId | null = null;
  let near = Infinity;
  for (const { id } of SHOPS) {
    const dx = Math.abs(spots[id].x + SHOP.w / 2 - x);
    const dy = Math.abs(spots[id].y + SHOP.h / 2 - y);
    if (dx < SHOP.w / 2 + 12 && dy < SHOP.h / 2 + 12 && Math.hypot(dx, dy) < near) {
      near = Math.hypot(dx, dy);
      found = id;
    }
  }
  return found;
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
 * The path through every shop that is awake, from top to bottom. A sleeping
 * shop only cuts the curve at its height without bending it, so the path always
 * has the same number of points and can glide to a shop as it wakes.
 */
export function road(spots: Spots, awake: Awake, { w, h }: Size): number[] {
  const stop = (id: ShopId): Point => [spots[id].x + SHOP.w / 2, spots[id].y + 76];
  const byHeight = (a: Point, b: Point) => a[1] - b[1];
  const ids = SHOPS.map(s => s.id);
  const curves: Curve[] = [];
  let from: Point = [w - 90, 0];
  for (const to of [...ids.filter(id => awake[id]).map(stop).sort(byHeight), [w / 2, h + 36] as Point]) {
    const bend = Math.max(34, (to[1] - from[1]) / 2);
    curves.push([from, [from[0], from[1] + bend], [to[0], to[1] - bend], to]);
    from = to;
  }
  for (const [, y] of ids.filter(id => !awake[id]).map(stop)) {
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
