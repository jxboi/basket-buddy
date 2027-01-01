import type { PictureId } from '../data';
import { box, clamp, INK, mix, oval, shuffled, WIDE, type Game, type Stage } from './stage';

// One tap drops the grocery that swings on the line. The tower stands as a real one would: what lies above a grocery
// has its weight above the spot where the two touch, or it tips over, and that is the end.

/** The groceries that can stand on each other, with the box that each drawing fills on its sheet. `top` and `foot` are for one that is narrower there. */
const FOOD: [id: PictureId, x: number, y: number, w: number, h: number, top?: number, foot?: number][] = [
  ['cereal', 16, 10, 90, 126], ['tofu', 8, 46, 104, 88], ['cans', 18, 15, 84, 117], ['drinks', 22, 12, 76, 124, 66, 72], ['flour', 14, 10, 92, 126, 80],
  ['butter', 2, 42, 116, 92, 84, 97], ['milk', 22, 10, 76, 126, 44], ['jam', 14, 14, 92, 122], ['kopi', 12, 16, 96, 120, 96, 80], ['towel', 22, 19, 76, 117],
  ['spices', 22, 8, 76, 128], ['rice', 15, 6, 90, 127, 54], ['books', 14, 6, 90, 130],
];
export const TOWER_ART = FOOD.map(([id]) => id);
const ZOOM = 0.78;
const GRAVITY = 1900;
/** Half the bench. */
const BENCH = 125;
/** The edge forgives this much. */
const SLACK = 2;
const LIGHT = '#FFFFFF';
/** From this height white can be read better than plum behind the score, which is above what the tower has reached. */
const NIGHT = 1900;
const SKY: [from: number, colour: [number, number, number]][] = [[0, [255, 194, 212]], [700, [191, 230, 245]], [1900, [201, 181, 245]], [3000, [74, 16, 48]]];
const STARS = Array.from({ length: 46 }, (_, i) => ({ x: (i * 97) % 390, y: 1900 + ((i * 173) % 2600), r: 1.5 + (i % 3) }));
const CLOUDS = [[70, 420, 1], [320, 900, 0.8], [120, 1240, 1.1], [300, 1620, 0.9], [60, 1900, 0.7]] as const;

function sky(height: number): string {
  const next = SKY.findIndex(([from]) => from > height);
  const [from, a] = next < 0 ? SKY.at(-1)! : SKY[next - 1]!;
  if (next < 0) return `rgb(${a})`;
  const [to, b] = SKY[next]!;
  return `rgb(${a.map((v, i) => Math.round(mix(v, b[i]!, (height - from) / (to - from))))})`;
}

/** A grocery as weight: the middle of its foot, how wide it is there and at its top, and how high. */
interface Block {
  x: number;
  w: number;
  top: number;
  h: number;
}
/** How each part of a tower lies on what is under it, from the top down. */
function joints(tower: readonly Block[]) {
  let weight = 0;
  let moment = 0;
  return tower.map((_, i) => tower.length - 1 - i).map(at => {
    const b = tower[at]!;
    const under = tower[at - 1] ?? { x: 0, top: BENCH * 2 };
    weight += b.w * b.h;
    moment += b.w * b.h * b.x;
    const left = Math.max(b.x - b.w / 2, under.x - under.top / 2);
    const right = Math.min(b.x + b.w / 2, under.x + under.top / 2);
    // From -1 to 1 the weight above is held
    return { at, left, right, load: (moment / weight - (left + right) / 2) / ((right - left) / 2 + SLACK) };
  });
}
/** Where a tower tips over, if it does: from which grocery up, and around which edge. */
export function tips(tower: readonly Block[]): { at: number; way: number; edge: number } | undefined {
  const weak = joints(tower).find(j => Math.abs(j.load) > 1);
  return weak && { at: weak.at, way: Math.sign(weak.load), edge: weak.load > 0 ? weak.right : weak.left };
}

interface Piece extends Block {
  id: PictureId;
  wide: number;
  /** Where its foot is on the sheet of the drawing. */
  cx: number;
  cy: number;
  y: number;
}
/** One in the air. Here x and y are its middle on the screen. */
type Loose = Piece & { vx: number; vy: number; turn: number; spin: number; way: number };
/** Half the room that one takes as it is turned, from side to side and from top to bottom. */
const halves = ({ wide, h, turn }: Loose): [number, number] => {
  const [sin, cos] = [Math.abs(Math.sin(turn)), Math.abs(Math.cos(turn))];
  return [(cos * wide + sin * h) / 2, (cos * h + sin * wide) / 2];
};

export function towerGame(stage: Stage): Game & { off(): number } {
  const base = () => stage.high - 154;
  // On a taller phone the line hangs as on the coin jar page, lower under the score
  const line = () => 126 + (stage.high - 690) * 0.27;
  const tower: (Piece & { t: number })[] = [];
  let loose: Loose[] = [];
  /** The part that is tipping over, still in one piece, around the edge at x and y. */
  let tipping: { x: number; y: number; way: number; turn: number; spin: number; tall: number; parts: (Loose & { dx: number; dy: number })[] } | null = null;
  let stood = 0;
  let tilt = 0;
  let deck: typeof FOOD = [];
  let now: (Piece & { speed: number; falls: boolean; born: number }) | null = null;
  let high = 0;
  let view = 0;
  let lean = 0;
  let sway = 0;
  let swing = 0;
  let row = 0;
  let peg = 195;

  /** How far the tower leans at a height. */
  const bend = (y: number) => lean * y * (0.4 + (0.6 * y) / Math.max(300, high));
  /** How much of the tower shows. Less on a low phone, so that the words above it stay clear of the line. */
  const shows = () => 190 - Math.max(0, 844 - stage.high) * 0.5;
  const ink = () => (view > NIGHT ? LIGHT : INK);
  const next = () => {
    if (!deck.length) deck = shuffled(FOOD);
    const [id, x, y, w, h, top = w, foot = w] = deck.pop()!;
    now = { id, w: foot * ZOOM, wide: w * ZOOM, top: top * ZOOM, h: h * ZOOM, cx: x + w / 2, cy: y + h, x: 195, y: 0, speed: 0, falls: false, born: stage.time };
  };
  next();

  const tip = ({ at, way, edge }: NonNullable<ReturnType<typeof tips>>) => {
    const parts = tower.splice(at);
    const foot = parts[0]!.y;
    const x = 195 + bend(foot) + edge;
    const y = base() - foot + view;
    tipping = {
      x, y, way, turn: 0, spin: way * 0.5, tall: high + parts.at(-1)!.h - foot,
      parts: parts.map(p => ({ ...p, dx: 195 + bend(p.y) + p.x - x, dy: foot - p.y - p.h / 2, vx: 0, vy: 0, turn: 0, spin: 0, way })),
    };
    topple(0);
    stage.burst(x, y, ['#FFFFFF', '#FFD34E'], 8);
    stage.hold(0.05);
    // The score is kept at once, and the card waits for the fall
    stage.end(tipping.parts.at(-1)!.id, 0.5);
  };
  /** Turns around the edge first, quicker and quicker, and then every grocery falls for itself. */
  const topple = (h: number) => {
    if (!tipping) return;
    const f = tipping;
    f.spin += (f.way * 1.5 * GRAVITY * Math.sin(Math.abs(f.turn) + 0.16) * h) / clamp(f.tall, 90, 260);
    f.turn += f.spin * h;
    const [sin, cos] = [Math.sin(f.turn), Math.cos(f.turn)];
    for (const p of f.parts) {
      const [dx, dy] = [p.dx * cos - p.dy * sin, p.dx * sin + p.dy * cos];
      Object.assign(p, { x: f.x + dx, y: f.y + dy, turn: lean * 0.8 + f.turn, vx: -f.spin * dy, vy: f.spin * dx });
    }
    if (Math.abs(f.turn) < 0.55) return;
    loose.push(...f.parts.map(p => ({ ...p, spin: f.spin * (0.7 + Math.random() * 0.9) })));
    tipping = null;
    stage.shake(10);
  };

  const land = (piece: Piece & { speed: number }) => {
    const below = tower.at(-1);
    const lies = below?.x ?? 0;
    const off = piece.x - 195 - bend(high) - lies;
    const top = base() - high + view;
    const at = 195 + bend(high) + lies;
    now = null;
    // Right past it, without touching
    if (below && Math.abs(off) > (below.top + piece.w) / 2) {
      loose.push({ ...piece, y: top - piece.h / 2, vx: Math.sign(off) * 60, vy: piece.speed, turn: 0, spin: Math.sign(off), way: Math.sign(off) });
      return stage.end(piece.id);
    }
    const neat = below !== undefined && Math.abs(off) < 7;
    tower.push({ ...piece, x: neat ? lies : lies + off, y: high, t: 0 });
    const weak = tips(tower);
    if (weak) return tip(weak);
    stood++;
    high += piece.h;
    sway = neat ? sway * 0.6 : sway + Math.abs(off) * 0.0002;
    row = neat ? row + 1 : 0;
    if (neat) {
      stage.say(at, top - piece.h - 20, row > 1 ? `Perfect ×${row}` : 'Perfect!', ink());
      stage.burst(at, top, ['#FFD34E', '#FFFFFF', '#F2455B'], 16, 280);
      stage.hold(0.04);
    } else {
      stage.burst(at + off, top, ['#FFFFFF'], 5, 120);
      stage.shake(2.5);
    }
    next();
  };
  const drop = () => {
    if (!now || now.falls) return;
    now.falls = true;
    peg = now.x;
  };

  return {
    score: () => stood, ink,
    /** How far beside the middle of the tower the next one hangs. */
    off: () => (now && !now.falls ? now.x - 195 - bend(high) - (tower.at(-1)?.x ?? 0) : NaN),
    down: drop,
    key: (_, down, again) => void (down && !again && drop()),
    step(h) {
      const pace = Math.min(1, tower.length / 30);
      swing += h * mix(1.7, 3.1, pace);
      lean = Math.sin(stage.time * 1.5) * Math.min(0.05, 40 / Math.max(1, high), sway + Math.max(0, tower.length - 4) * 0.0009) + tilt;
      // It bends to the side where it is about to tip over
      const load = joints(tower).reduce((most, j) => (Math.abs(j.load) > Math.abs(most) ? j.load : most), 0);
      tilt += ((stage.over ? tilt : Math.sign(load) * Math.max(0, Math.abs(load) - 0.4) * 0.05) - tilt) * (1 - Math.exp(-6 * h));
      view += (Math.max(0, high - shows()) - view) * (1 - Math.exp(-5 * h));
      for (const t of tower) t.t += h;
      topple(h);
      let push = 0;
      for (const l of loose) {
        const held = halves(l)[1];
        // On the bench, or beside it on the floor
        const ground = base() + view + (Math.abs(l.x - 195) < BENCH && l.y + held < base() + view + 8 ? 0 : 46);
        l.vy += GRAVITY * h;
        l.y += l.vy * h;
        l.x += l.vx * h;
        l.turn += l.spin * h;
        const [aside, half] = halves(l);
        for (const t of tower) {
          const foot = base() - t.y + view;
          if (l.y + half < foot - t.h || l.y - half > foot) continue;
          push = Math.max(push, aside + t.wide / 2 - l.way * (l.x - 195 - bend(t.y) - t.x));
        }
        if (l.y + half < ground) continue;
        // There it bounces a bit, and comes to lie on a side
        l.y = ground - half;
        l.vy *= -0.3;
        l.vx *= 1 - 5 * h;
        l.spin = (Math.round(l.turn / (Math.PI / 2)) * (Math.PI / 2) - l.turn) * 12;
      }
      // What still stands pushes them aside, all by the same, so that they don't slide into each other
      for (const l of loose) l.x += l.way * Math.min(push, 420 * h);
      loose = loose.filter(l => l.y < stage.high + 200);
      if (!now) return;
      if (!now.falls) return void (peg = now.x = 195 + Math.sin(swing) * mix(104, 132, pace));
      now.speed += 2600 * h;
      now.y += now.speed * h;
      if (line() + 14 + now.h + now.y >= base() - high + view) land(now);
    },
    draw(g) {
      const tall = stage.high;
      const grounds = g.createLinearGradient(0, tall, 0, 0);
      grounds.addColorStop(0, sky(view));
      grounds.addColorStop(1, sky(view + 500));
      g.fillStyle = grounds;
      g.fillRect(-2000, -20, 4400, tall + 40);
      for (const { x, y, r } of STARS) oval(g, x, base() - y + view * 0.9, r, r, '#FFF6E6', clamp((view - 1900) / 700, 0, 0.9));
      for (const [x, y, size] of CLOUDS) {
        const cy = base() - y + view * 0.8;
        for (const [dx, dy, rx, ry] of [[0, 0, 46, 17], [-14, -14, 22, 19], [14, -10, 18, 15]] as const) oval(g, x + dx * size, cy + dy * size, rx * size, ry * size, '#FFFFFF');
      }
      const ground = base() + view;
      if (ground < tall + 60) {
        box(g, -2000, ground - 50, 4400, tall, 0, '#FF9DB9');
        oval(g, 195, ground + 46, 146, 9, INK, 0.14);
        box(g, 195 - BENCH, ground, BENCH * 2, 15, 7, '#FFF6E6');
        box(g, 92, ground + 15, 12, 30, 3, '#D9A47C');
        box(g, 286, ground + 15, 12, 30, 3, '#D9A47C');
      }
      for (const t of tower) {
        const y = base() - t.y + view;
        if (y - t.h > tall + 20) continue;
        const give = t.t < 0.22 ? Math.sin((t.t / 0.22) * Math.PI) * (1 - t.t / 0.22) * 0.22 : 0;
        // A shadow where it stands, because the pale foot of a can looks like the sky
        oval(g, 195 + bend(t.y) + t.x, y - 1, t.w * 0.46, 3, INK, 0.2);
        stage.sprite(g, t.id, 195 + bend(t.y) + t.x, y, ZOOM, { turn: lean * 0.8, cx: t.cx, cy: t.cy, sx: 1 + give, sy: 1 - give });
      }
      // The line with its peg, as on the coin jar page
      g.strokeStyle = ink();
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(-2000, line() - 26);
      g.lineTo(-10, line() - 26);
      g.quadraticCurveTo(peg, line() + 20, WIDE + 10, line() - 26);
      g.lineTo(2400, line() - 26);
      g.stroke();
      if (now) {
        const grown = now.falls ? 1 : Math.min(1, (stage.time - now.born) / 0.14);
        stage.sprite(g, now.id, now.x, line() + 14 + now.h * grown + now.y, ZOOM * grown, { turn: now.falls ? 0 : Math.cos(swing) * -0.07, cx: now.cx, cy: now.cy });
        box(g, peg - 6, line() - 11, 12, 26, 4, '#F2455B');
      }
      for (const l of [...(tipping?.parts ?? []), ...loose]) stage.sprite(g, l.id, l.x, l.y, ZOOM, { turn: l.turn, cx: l.cx, cy: l.cy - l.h / ZOOM / 2 });
      stage.hint(g, 195, tall - 254, 'tap');
    },
  };
}
