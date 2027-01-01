import type { PictureId } from '../data';
import { box, clamp, INK, mix, oval, shuffled, WIDE, type Game, type Stage } from './stage';

// One tap drops the grocery that swings on the line. When one slips off the tower, it is over.

/** The groceries that can stand on each other, with the box that each drawing fills on its sheet. */
const FOOD: [id: PictureId, x: number, y: number, w: number, h: number][] = [
  ['cereal', 16, 10, 90, 126], ['tofu', 8, 46, 104, 88], ['cans', 18, 15, 84, 117], ['drinks', 22, 12, 76, 124], ['flour', 14, 10, 92, 126],
  ['butter', 2, 42, 116, 92], ['milk', 22, 10, 76, 126], ['jam', 14, 14, 92, 122], ['kopi', 12, 16, 96, 120], ['towel', 22, 19, 76, 117],
  ['spices', 22, 8, 76, 128], ['rice', 15, 6, 90, 127], ['books', 14, 6, 90, 130],
];
export const TOWER_ART = FOOD.map(([id]) => id);
const ZOOM = 0.78;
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

interface Piece {
  id: PictureId;
  w: number;
  h: number;
  /** Where its foot is on the sheet of the drawing. */
  cx: number;
  cy: number;
  x: number;
  y: number;
}

export function towerGame(stage: Stage): Game & { off(): number } {
  const base = () => stage.high - 154;
  // On a taller phone the line hangs as on the coin jar page, lower under the score
  const line = () => 126 + (stage.high - 690) * 0.27;
  const tower: (Piece & { t: number })[] = [];
  let loose: (Piece & { vx: number; vy: number; turn: number; spin: number })[] = [];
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
    const [id, x, y, w, h] = deck.pop()!;
    now = { id, w: w * ZOOM, h: h * ZOOM, cx: x + w / 2, cy: y + h, x: 195, y: 0, speed: 0, falls: false, born: stage.time };
  };
  next();

  const land = (piece: Piece) => {
    const below = tower.at(-1);
    const lies = below?.x ?? 0;
    const off = piece.x - 195 - bend(high) - lies;
    const top = base() - high + view;
    const at = 195 + bend(high) + lies;
    now = null;
    if (Math.abs(off) > (below ? below.w / 2 + 2 : 112)) {
      const way = Math.sign(off);
      // It turns over as it passes the edge
      loose.push({ ...piece, y: top, vx: way * 150, vy: -140, turn: 0, spin: way * 5 });
      stage.shake(10);
      stage.hold(0.07);
      stage.burst(at + way * 40, top, ['#FFFFFF', '#FFD34E'], 12);
      return stage.end(piece.id);
    }
    const neat = below !== undefined && Math.abs(off) < 7;
    tower.push({ ...piece, x: neat ? lies : lies + off, y: high, t: 0 });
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
    score: () => tower.length, ink,
    /** How far beside the middle of the tower the next one hangs. */
    off: () => (now && !now.falls ? now.x - 195 - bend(high) - (tower.at(-1)?.x ?? 0) : NaN),
    down: drop,
    key: (_, down, again) => void (down && !again && drop()),
    step(h) {
      const pace = Math.min(1, tower.length / 30);
      swing += h * mix(1.7, 3.1, pace);
      lean = Math.sin(stage.time * 1.5) * Math.min(0.05, sway + Math.max(0, tower.length - 4) * 0.0009);
      view += (Math.max(0, high - shows()) - view) * (1 - Math.exp(-5 * h));
      for (const t of tower) t.t += h;
      for (const l of loose) {
        l.vy += 1900 * h;
        l.y += l.vy * h;
        l.x += l.vx * h;
        l.turn += l.spin * h;
      }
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
        box(g, 70, ground, 250, 15, 7, '#FFF6E6');
        box(g, 92, ground + 15, 12, 30, 3, '#D9A47C');
        box(g, 286, ground + 15, 12, 30, 3, '#D9A47C');
      }
      for (const t of tower) {
        const y = base() - t.y + view;
        if (y - t.h > tall + 20) continue;
        const give = t.t < 0.22 ? Math.sin((t.t / 0.22) * Math.PI) * (1 - t.t / 0.22) * 0.22 : 0;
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
      for (const l of loose) stage.sprite(g, l.id, l.x, l.y - l.h / 2, ZOOM, { turn: l.turn, cx: l.cx, cy: l.cy - l.h / ZOOM / 2 });
      stage.hint(g, 195, tall - 254, 'tap');
    },
  };
}
