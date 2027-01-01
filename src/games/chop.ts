import type { PictureId } from '../data';
import { box, clamp, INK, mix, oval, shuffled, WIDE, type Game, type Stage } from './stage';

// Groceries jump up from behind the counter and a swipe cuts them. Three that get away and it is over.
// A durian is too hard to cut, and trying costs one too.

/** The colour inside each, and of its splash. */
const FOOD: [id: PictureId, inside: string, splash: string][] = [
  ['strawberries', '#FFD0C4', '#F2455B'], ['oranges', '#FFD08A', '#F58222'], ['bread', '#FFF0D2', '#C97B45'], ['cheese', '#FFF3C9', '#F6B042'],
  ['carrots', '#FFC48A', '#F07F2E'], ['tomatoes', '#FFB09E', '#E8533F'], ['bananas', '#FFFBE0', '#F6D24A'], ['greens', '#DDF0C0', '#2F9E6A'],
  ['mushrooms', '#FFFBEF', '#B5683A'], ['pineapple', '#FFE27A', '#E8902A'], ['avocado', '#F0F7C4', '#3E7D4C'], ['grapes', '#D9C8FF', '#7A56C8'],
  ['pears', '#F3F8D8', '#A9CC5C'], ['eggplant', '#F4EBD0', '#8A5CC2'], ['corn', '#FFF6C0', '#E8B030'], ['cake', '#FFF3DC', '#FF8FB0'],
];
export const CHOP_FOOD = FOOD.map(([id]) => id);
export const CHOP_ART: PictureId[] = [...CHOP_FOOD, 'durian'];
const LIVES = 3;
const SIZE = 0.68;
/** How near a swipe has to come. Less for a durian, so that it only counts when it was really hit. */
const REACH = 37;
const THORNS = 27;
/** As high as the mock-up. On another phone everything jumps higher or lower, and takes as long. */
const TALL = 844;
/** Seconds that the finger leaves a trail. */
const TRAIL = 0.13;
/** Cuts further apart than this are not one swipe. */
const ROW = 0.3;

interface Flying {
  id: PictureId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  turn: number;
  spin: number;
  /** The first one waits in the air until it is cut. */
  waits?: true;
  /** A durian that was hit. */
  hit?: true;
  gone?: true;
}
interface Half extends Omit<Flying, 'waits' | 'hit' | 'gone'> {
  /** The cut, as the grocery lay. */
  cut: number;
  side: -1 | 1;
  from: number;
  to: number;
}

export function chopGame(stage: Stage): Game & { flying(): Flying[]; lost(): number } {
  const counter = () => stage.high - 76;
  const below = () => stage.high - 14;
  const pace = () => Math.min(1, clock / 70);
  const pull = () => (mix(900, 1350, pace()) * stage.high) / TALL;
  let clock = 0;
  let score = 0;
  let lost = 0;
  let next = 0.5;
  let rest = 0;
  let waiting = true;
  let last: PictureId = 'oranges';
  let bag = shuffled(CHOP_FOOD);
  let coming: { id: PictureId; t: number }[] = [];
  let flying: Flying[] = [{ id: 'oranges', x: 195, y: stage.high * 0.474, vx: 0, vy: 0, turn: 0, spin: 0, waits: true }];
  let halves: Half[] = [];
  let stains: { x: number; y: number; fill: string; t: number; drops: [x: number, y: number, r: number][] }[] = [];
  let finger: [x: number, y: number] | null = null;
  let trail: { x: number; y: number; t: number }[] = [];
  let row: { count: number; t: number; x: number; y: number } | null = null;

  const dots = () => 0.143 * (stage.high - 690) + 88;
  /** Words rise as they go, and stay clear of the dots. */
  const say = (x: number, y: number, words: string) => stage.say(x, Math.max(y, dots() + 72), words);
  const coloursOf = (id: PictureId) => FOOD.find(f => f[0] === id)!;
  const endRow = () => {
    if (row && row.count > 2) {
      score += row.count;
      say(row.x, row.y - 54, `${row.count > 4 ? 'Chop chop!' : row.count > 3 ? 'Great!' : 'Nice!'} +${row.count}`);
      stage.shake(Math.min(5, row.count));
    }
    row = null;
  };
  const lose = () => {
    lost++;
    if (lost < LIVES || stage.over) return;
    endRow();
    finger = null;
    stage.end(last);
  };
  const cut = (f: Flying, way: number) => {
    if (f.id === 'durian') {
      endRow();
      Object.assign(f, { hit: true, vx: f.x < 195 ? -190 : 190, vy: -260, spin: f.x < 195 ? -6 : 6 });
      // The finger has to come down again
      finger = null;
      last = 'durian';
      say(f.x, f.y - 50, 'Ouch!');
      stage.burst(f.x, f.y, ['#94A83C', '#6C7F22', '#FFFFFF'], 14, 260);
      stage.hold(0.09);
      stage.shake(8);
      return lose();
    }
    f.gone = true;
    score++;
    const [id, inside, splash] = coloursOf(f.id);
    const [from, to] = stage.across(`cut ${id}`, way - f.turn);
    const nx = -Math.sin(way);
    const ny = Math.cos(way);
    for (const side of [-1, 1] as const) {
      halves.push({
        id, x: f.x + nx * side * 3, y: f.y + ny * side * 3, vx: f.vx * 0.5 + nx * side * 105, vy: Math.min(f.vy * 0.35, 40) - 130 + ny * side * 60,
        turn: f.turn, spin: side * (1.6 + Math.random() * 2), cut: way - f.turn, side, from, to,
      });
    }
    const drops = Array.from({ length: 7 }, (_, i): [number, number, number] => {
      const to = way + (i % 2 ? Math.PI : 0) + (Math.random() - 0.5) * 1.1;
      const far = i ? 18 + Math.random() * 40 : 0;
      return [Math.cos(to) * far, Math.sin(to) * far, i ? 4 + Math.random() * 9 : 24];
    });
    stains = [...stains.slice(-9), { x: f.x, y: f.y, fill: splash, t: 0, drops }];
    stage.burst(f.x, f.y, [splash, inside], 9, 270);
    stage.hold(0.025);
    waiting = false;
    row = { count: (row?.count ?? 0) + 1, t: 0, x: f.x, y: f.y };
  };
  const down = (x: number, y: number) => {
    finger = [x, y];
    trail = [{ x, y, t: stage.time }];
  };
  const move = (x: number, y: number) => {
    if (!finger) return;
    const [ax, ay] = finger;
    const dx = x - ax;
    const dy = y - ay;
    const far = Math.hypot(dx, dy);
    if (far < 3) return;
    finger = [x, y];
    trail.push({ x, y, t: stage.time });
    for (const f of flying) {
      if (f.gone || f.hit || f.y > counter() + 10) continue;
      const t = clamp(((f.x - ax) * dx + (f.y - ay) * dy) / (far * far), 0, 1);
      if (Math.hypot(ax + dx * t - f.x, ay + dy * t - f.y) < (f.id === 'durian' ? THORNS : REACH)) cut(f, Math.atan2(dy, dx));
      if (!finger) return;
    }
  };
  const up = () => {
    finger = null;
    endRow();
    // Not cut yet, so the hand shows it again
    if (waiting) stage.touched = false;
  };

  const jump = (id: PictureId) => {
    const g = pull();
    const top = stage.high * (0.18 + Math.random() * 0.27);
    const vy = -Math.sqrt(2 * g * (below() - top));
    const x = 50 + Math.random() * 290;
    const to = clamp(x + (x < 195 ? 1 : -1) * Math.random() * 190, 50, 340);
    flying.push({ id, x, y: below(), vx: (to - x) / ((-2 * vy) / g), vy, turn: (Math.random() - 0.5) * 0.8, spin: (Math.random() - 0.5) * 4 });
  };
  /** A few at once or one after the other. More of them, closer together, the longer it lasts. */
  const wave = () => {
    const count = clock < 4 ? 1 : 1 + Math.floor(Math.random() * (1.9 + pace() * 3.3));
    const gap = Math.random() < 0.5 ? 0.05 : 0.24 - pace() * 0.08;
    for (let i = 0; i < count; i++) {
      if (!bag.length) bag = shuffled(CHOP_FOOD);
      coming.push({ id: bag.pop()!, t: i * gap });
    }
    if (clock > 9 && Math.random() < 0.28 + pace() * 0.42) coming.push({ id: 'durian', t: Math.random() * count * gap });
    if (clock > 50 && Math.random() < 0.35) coming.push({ id: 'durian', t: 0.3 });
    next = mix(1.5, 0.95, pace()) + count * gap;
  };

  /** White and sharp at the end, with a dark edge so that it shows on pink. */
  const blade = (g: CanvasRenderingContext2D) => {
    trail = trail.filter(p => stage.time - p.t < TRAIL);
    if (trail.length < 2) return;
    for (const [edge, fill] of [[2.5, INK], [0, '#FFFFFF']] as const) {
      const there: [number, number][] = [];
      const back: [number, number][] = [];
      trail.forEach((p, i) => {
        const a = trail[Math.max(0, i - 1)]!;
        const b = trail[Math.min(trail.length - 1, i + 1)]!;
        const long = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const wide = (i / (trail.length - 1)) * 6 + (i ? edge : 0);
        const nx = (-(b.y - a.y) / long) * wide;
        const ny = ((b.x - a.x) / long) * wide;
        there.push([p.x + nx, p.y + ny]);
        back.unshift([p.x - nx, p.y - ny]);
      });
      g.fillStyle = fill;
      g.beginPath();
      for (const [x, y] of [...there, ...back]) g.lineTo(x, y);
      g.fill();
      const tip = trail.at(-1)!;
      oval(g, tip.x, tip.y, 6 + edge, 6 + edge, fill);
    }
  };

  return {
    score: () => score, flying: () => flying, lost: () => lost, down, move, up,
    // Without a finger: a cut straight across the middle
    key(key, pressed, again) {
      if (key !== ' ' || !pressed || again || rest > 0) return;
      rest = 0.4;
      const y = stage.high * 0.474;
      down(0, y);
      for (let x = 30; x <= WIDE && !stage.over; x += 30) move(x, y);
      up();
    },
    step(h) {
      const g = pull();
      rest -= h;
      for (const f of flying) {
        if (f.waits) {
          f.y = stage.high * 0.474 + Math.sin(stage.time * 2.6) * 9;
          f.turn = Math.sin(stage.time * 1.9) * 0.1;
          continue;
        }
        f.vy += g * h;
        f.x += f.vx * h;
        f.y += f.vy * h;
        f.turn += f.spin * h;
        if (f.y < stage.high + 1 || f.vy < 0) continue;
        f.gone = true;
        if (f.id === 'durian' || stage.over) continue;
        last = f.id;
        stage.burst(f.x, counter(), ['#FFFFFF', '#FFC2D4'], 9, 190);
        stage.shake(6);
        lose();
      }
      flying = flying.filter(f => !f.gone);
      for (const p of halves) {
        p.vy += 1150 * h;
        p.x += p.vx * h;
        p.y += p.vy * h;
        p.turn += p.spin * h;
      }
      halves = halves.filter(p => p.y < stage.high + 76);
      for (const s of stains) s.t += h;
      stains = stains.filter(s => s.t < 2.4);
      if (row && (row.t += h) > ROW) endRow();
      if (stage.over || waiting) return;
      clock += h;
      for (const c of coming) if ((c.t -= h) <= 0) jump(c.id);
      coming = coming.filter(c => c.t > 0);
      if ((next -= h) <= 0) wave();
    },
    draw(g) {
      const high = stage.high;
      box(g, -2000, -20, 4400, high + 40, 0, '#FFC2D4');
      for (const s of stains) {
        const grown = Math.min(1, 0.6 + s.t * 6);
        for (const [x, y, r] of s.drops) oval(g, s.x + x * grown, s.y + y * grown, r * grown, r * grown, s.fill, 0.34 * Math.min(1, (2.4 - s.t) / 1.2));
      }
      for (let i = 0; i < LIVES; i++) oval(g, 171 + i * 24, dots(), 7, 7, i < LIVES - lost ? INK : '#FF9DB9');
      for (const p of halves) {
        const [id, inside, splash] = coloursOf(p.id);
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.turn + p.cut);
        g.save();
        g.beginPath();
        g.rect(-80, p.side < 0 ? -80 : 0, 160, 80);
        g.clip();
        stage.sprite(g, `cut ${id}`, 0, 0, SIZE, { turn: -p.cut });
        g.restore();
        const middle = ((p.from + p.to) / 2) * SIZE;
        const half = ((p.to - p.from) / 2) * SIZE;
        oval(g, middle, 0, half, 6.1, splash);
        oval(g, middle, 0, Math.max(0, half - 2), 4.4, inside);
        g.restore();
      }
      for (const f of flying) stage.sprite(g, f.id, f.x, f.y, SIZE, { turn: f.turn });
      // The counter with its chopping board
      box(g, -2000, counter(), 4400, 200, 0, '#FF9DB9');
      box(g, 75, counter() + 18, 240, 26, 13, '#D9A47C');
      oval(g, 295, counter() + 31, 6, 6, '#FF9DB9');
      blade(g);
      if (!waiting || stage.touched) return;
      const t = (stage.time % 1.7) / 1.7;
      const x = mix(-95, 95, clamp((t - 0.15) / 0.5, 0, 1));
      g.globalAlpha = t > 0.8 ? (1 - t) / 0.2 : Math.min(1, t / 0.1);
      stage.sprite(g, 'hand', 195 + x, high * 0.503 - x * 0.35, 0.72, { turn: -0.12, cx: 34, cy: 14 });
      g.globalAlpha = 1;
    },
  };
}
