import type { PictureId } from '../data';
import { any, box, clamp, INK, mix, oval, shuffled, WIDE, type Game, type Stage } from './stage';

// The basket follows the finger. Three groceries on the floor and it is over. A durian hurts, so that one is left to fall.

// No ice cream: its scoop has the colour of the background
const FOOD: PictureId[] = [
  'strawberries', 'milk', 'oranges', 'bread', 'eggs', 'cheese', 'carrots', 'tomatoes', 'bananas', 'fish', 'greens', 'mushrooms',
  'pineapple', 'biscuits', 'avocado', 'juice', 'grapes', 'pears', 'eggplant', 'corn', 'cake',
];
export const CATCH_ART: PictureId[] = [...FOOD, 'durian'];
export const LIVES = 3;
const SIZE = 0.56;
/** Half the basket, so that it never leaves the screen. */
const EDGE = 64;
/** As high as the fall is on the mock-up. On another phone everything falls faster or slower, and takes as long. */
const FALL = 600;
const TOP = -40;
/** How near to the side a grocery can fall. */
const LEFT = 46;

interface Falling {
  id: PictureId;
  x: number;
  y: number;
  speed: number;
  turn: number;
  spin: number;
  /** Thrown out of the basket, sideways. */
  out?: number;
  gone?: true;
}

export function catchGame(stage: Stage): Game & { falling(): Falling[]; aim(): number; lost(): number } {
  const floor = () => stage.high - 102;
  const rim = () => stage.high - 284;
  let clock = 0;
  let x = 195;
  let aim = 195;
  let push = 0;
  let squash = 0;
  let hurt = 0;
  let caught = 0;
  let lost = 0;
  let next = 0.25;
  /** Seconds between the last grocery and the one that comes now. */
  let gap = 1;
  /** The last one that was thrown in. */
  let last = { id: 'bread' as PictureId, x: 195 };
  let bag = shuffled(FOOD);
  let falling: Falling[] = [];
  const dropped: { id: PictureId; x: number; t: number; turn: number }[] = [];

  const lose = (at: number, art: PictureId) => {
    lost++;
    stage.shake(7);
    stage.burst(at, floor() - 10, ['#FFFFFF', '#FFC2D4'], 8, 160);
    if (lost >= LIVES) stage.end(art);
  };
  const into = (f: Falling) => {
    f.gone = true;
    if (f.id === 'durian') {
      hurt = 0.8;
      stage.say(x, rim() - 50, 'Ouch!');
      stage.hold(0.06);
      falling.push({ ...f, gone: undefined, out: f.x < 195 ? -160 : 160, speed: -420 });
      return lose(x, 'durian');
    }
    caught++;
    squash = 1;
    const round = caught % 10 === 0;
    stage.burst(f.x, rim(), ['#FFFFFF', '#FFD34E', '#FF9DB9'], round ? 20 : 5, round ? 300 : 150);
    if (round) stage.say(x, rim() - 50, any(['Yum!', 'Nice!', 'Great!']));
  };
  const throwIn = () => {
    // It gets quicker all the time, most of it in the first half minute
    const pace = 1 - Math.exp(-clock / 26);
    const thorn = caught > 4 && last.id !== 'durian' && Math.random() < 0.2 + pace * 0.15;
    if (!bag.length) bag = shuffled(FOOD);
    // Always a bit away from the last one, so the basket can't stay, and never further than a thumb can go in time
    const from = last.x;
    const far = Math.min(220, gap * 600) * (0.3 + Math.random() * 0.7);
    const room = [from - far, from + far].filter(at => at >= LEFT && at <= WIDE - LEFT);
    const f = {
      id: thorn ? 'durian' : bag.pop()!, x: room.length ? any(room) : from < 195 ? WIDE - LEFT : LEFT, y: TOP,
      speed: 250 + pace * 320, turn: (Math.random() - 0.5) * 0.6, spin: (Math.random() - 0.5) * 1.6,
    };
    last = { id: f.id, x: f.x };
    falling.push(f);
    next = gap = mix(0.95, 0.32, pace) * (0.85 + Math.random() * 0.3);
  };

  return {
    score: () => caught, falling: () => falling, aim: () => aim, lost: () => lost,
    down: at => void (aim = clamp(at, EDGE, WIDE - EDGE)),
    move: at => void (aim = clamp(at, EDGE, WIDE - EDGE)),
    key: (key, down) => void (push = !down ? 0 : key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : 0),
    step(h) {
      aim = clamp(aim + push * 520 * h, EDGE, WIDE - EDGE);
      x += (aim - x) * (1 - Math.exp(-34 * h));
      squash *= Math.exp(-11 * h);
      hurt = Math.max(0, hurt - h);
      const pull = (rim() - TOP) / FALL;
      for (const f of [...falling]) {
        const before = f.y;
        f.y += f.speed * h * (f.out ? 1 : pull);
        f.speed += (f.out ? 900 : 150) * h;
        f.turn += f.spin * h;
        f.x += (f.out ?? 0) * h;
        if (!stage.over && !f.out && before < rim() + 6 && f.y >= rim() + 6 && Math.abs(f.x - x) < 56) into(f);
        if (f.gone || f.y < floor() - 24) continue;
        f.gone = true;
        if (f.id === 'durian') stage.burst(f.x, floor(), ['#94A83C', '#6C7F22'], 6, 120);
        else if (!stage.over) {
          dropped.push({ id: f.id, x: clamp(f.x, 40, 350), t: 0, turn: f.x < 195 ? -1.5 : 1.5 });
          lose(f.x, f.id);
        }
      }
      falling = falling.filter(f => !f.gone);
      for (const d of dropped) d.t += h;
      // Nothing falls until the first touch, so there is time to see what to do
      if (stage.over || !stage.touched) return;
      clock += h;
      next -= h;
      if (next <= 0) throwIn();
    },
    draw(g) {
      const high = stage.high;
      box(g, -2000, -20, 4400, high + 40, 0, '#FFC2D4');
      box(g, -2000, high - 236, 4400, 300, 0, '#FF9DB9');
      for (let i = 0; i < LIVES; i++) oval(g, 171 + i * 24, 0.143 * (high - 690) + 88, 7, 7, i < LIVES - lost ? INK : '#FF9DB9');
      for (const d of dropped) {
        const t = Math.min(1, d.t / 0.18);
        oval(g, d.x, floor() + 20, 30, 6, INK, 0.13);
        stage.sprite(g, d.id, d.x, floor() - Math.sin(t * Math.PI) * 24, SIZE, { turn: d.turn * t });
      }
      const foot = high - 166;
      const give = { cx: 170, cy: 408, sx: 1 + squash * 0.07, sy: 1 - squash * 0.09 };
      oval(g, x, foot + 5, 56, 7, INK, 0.14);
      stage.sprite(g, 'basket back', x, foot, 0.4, give);
      for (const f of falling) if (f.y < rim() + 40 || f.out) stage.sprite(g, f.id, f.x, f.y, SIZE, { turn: f.turn });
      stage.sprite(g, hurt > 0 || stage.over ? 'basket hurt' : 'basket front', x, foot, 0.4, give);
      // Those that missed the basket pass in front of it
      for (const f of falling) if (f.y >= rim() + 40 && !f.out) stage.sprite(g, f.id, f.x, f.y, SIZE, { turn: f.turn });
      stage.hint(g, 195, high - 140, 'drag');
    },
  };
}
