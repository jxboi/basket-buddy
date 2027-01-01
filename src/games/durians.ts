import Matter, { type Body } from 'matter-js';
import type { PictureId } from '../data';
import { any, box, clamp, INK, mix, oval, type Game, type Stage } from './stage';

// Pull back, let go, and knock every durian down. Each level has a few throws. Grapes split in three at a tap.
// Falling and stacking is done by Matter.js. Everything is placed as on the mock-up, which is 844 high,
// and moves up or down as a whole on another phone.

const { Engine, Bodies, Composite, Events } = Matter;
const TALL = 844;
const FLOOR = 690;
/** Where the sling holds a fruit. */
const SX = 102;
const SY = 556;
/** How far it can be pulled, and how fast a fruit then flies, in design pixels a second. */
const PULL = 84;
const FAST = 960;
/** A shorter pull is no throw. */
const LEAST = 16;
/** The fruit is drawn a bit less far back than it is pulled, so that all of it stays on the screen. */
const SHOWN = 72 / PULL;
const ZOOM = 0.44;
const ROUND = 23;
/** Where each box lies on its sheet. */
const BOXES = {
  cereal: [16, 10, 90, 126], tofu: [8, 46, 104, 88], cans: [18, 15, 84, 117], drinks: [22, 12, 76, 124], flour: [14, 10, 92, 126],
  butter: [2, 42, 116, 92], milk: [22, 10, 76, 126], rice: [15, 6, 90, 127], books: [14, 6, 90, 130],
} satisfies Partial<Record<PictureId, [x: number, y: number, w: number, h: number]>>;
type BoxId = keyof typeof BOXES;
type Fruit = 'oranges' | 'tomatoes' | 'grapes';
export const DURIANS_ART: PictureId[] = [...(Object.keys(BOXES) as BoxId[]), 'oranges', 'tomatoes', 'grapes', 'durian'];

interface Builder {
  /** Stacks boxes from a height, and returns the height of the top. */
  up(x: number, from: number, ...ids: BoxId[]): number;
  plank(x: number, from: number, wide: number): number;
  shelf(x: number, top: number, wide: number): void;
  durian(x: number, from: number): void;
}
const O = 'oranges';
const T = 'tomatoes';
const G = 'grapes';
export const LEVELS: { fruit: Fruit[]; build(b: Builder): void }[] = [
  { fruit: [O, T, O], build: b => b.durian(290, b.up(290, FLOOR, 'tofu', 'tofu')) },
  {
    fruit: [O, G, T],
    build(b) {
      b.durian(216, b.up(216, FLOOR, 'books', 'books', 'books'));
      b.durian(312, b.up(312, FLOOR, 'cans'));
    },
  },
  {
    fruit: [O, T, O, T],
    build(b) {
      b.up(246, FLOOR, 'milk');
      const top = b.plank(293, b.up(340, FLOOR, 'milk'), 134);
      b.durian(293, FLOOR);
      b.durian(293, top);
    },
  },
  {
    fruit: [T, O, G, O, T],
    build(b) {
      b.up(244, FLOOR, 'cereal');
      const first = b.plank(293, b.up(342, FLOOR, 'cereal'), 142);
      b.durian(293, FLOOR);
      b.up(248, first, 'milk');
      b.durian(293, first);
      b.durian(293, b.plank(293, b.up(338, first, 'milk'), 126));
    },
  },
  {
    fruit: [O, G, T, G, O, T],
    build(b) {
      b.up(200, FLOOR, 'drinks');
      b.up(282, FLOOR, 'drinks');
      const first = b.plank(282, b.up(364, FLOOR, 'drinks'), 200);
      b.durian(241, FLOOR);
      b.durian(323, FLOOR);
      b.up(226, first, 'flour');
      b.durian(282, first);
      const second = b.plank(282, b.up(338, first, 'flour'), 154);
      b.durian(282, b.up(282, second, 'tofu'));
    },
  },
  {
    fruit: [G, O, T, G, O],
    build(b) {
      b.shelf(300, 392, 136);
      b.durian(262, 392);
      b.durian(330, b.up(330, 392, 'butter'));
      b.durian(300, b.up(300, FLOOR, 'rice', 'rice'));
    },
  },
];

type Thing = { body: Body; gone?: true } & (
  | { kind: 'box'; id: BoxId; cx: number; cy: number }
  | { kind: 'plank' | 'shelf'; wide: number }
  /** One that stands on the floor is not hurt by touching it. */
  | { kind: 'durian'; low: boolean; out?: true }
  | { kind: 'fruit'; id: Fruit; r: number; split: boolean; hit?: number }
);
type Thrown = Extract<Thing, { kind: 'fruit' }>;
type Spot = { x: number; y: number };

/** `from` is the level to start with. Without it the game goes on after the last one that was cleared. */
export function duriansGame(stage: Stage, from = stage.best < LEVELS.length ? stage.best : 0): Game & {
  throw(pull: Spot): boolean;
  left(): number;
  ready(): boolean;
} {
  let level = from;
  let cleared = from;
  let engine: Matter.Engine;
  let things: Thing[] = [];
  let queue: Fruit[] = [];
  let ready: Fruit | null = null;
  /** When it hopped onto the sling, and when the level appeared. */
  let hopped = 0;
  let seen = 0;
  let aim: Spot = { x: 0, y: 0 };
  let grip: Spot | null = null;
  const held = new Set<string>();
  let flown: Thrown[] = [];
  /** Nothing moves before a throw, and when everything lies still. */
  let live = false;
  let quiet = 0;
  let beat = 0;
  let skip = false;
  let won: number | null = null;
  let path: [number, number][] = [];
  let earlier: [number, number][] = [];

  const lift = () => stage.high - TALL;
  const left = () => things.filter(t => t.kind === 'durian').length;
  const say = (x: number, y: number, words: string) => stage.say(x, y + lift(), words);
  const burst = (x: number, y: number, colours: string[], count: number, force: number) => stage.burst(x, y + lift(), colours, count, force);

  const add = <K extends Thing>(thing: K): K => {
    things.push(thing);
    Composite.add(engine.world, thing.body);
    return thing;
  };
  const drop = (thing: Thing) => {
    thing.gone = true;
    Composite.remove(engine.world, thing.body);
    things = things.filter(t => t !== thing);
  };
  const builder: Builder = {
    up(x, from, ...ids) {
      for (const id of ids) {
        const [left, top, w, h] = BOXES[id];
        from -= h * ZOOM;
        const body = Bodies.rectangle(x, from + (h * ZOOM) / 2, w * ZOOM, h * ZOOM, { friction: 0.6, frictionStatic: 0.9, density: 0.001, restitution: 0.05 });
        add({ kind: 'box', id, cx: left + w / 2, cy: top + h / 2, body });
      }
      return from;
    },
    plank(x, from, wide) {
      add({ kind: 'plank', wide, body: Bodies.rectangle(x, from - 6, wide, 12, { friction: 0.6, frictionStatic: 0.9, density: 0.0012 }) });
      return from - 12;
    },
    shelf: (x, top, wide) => void add({ kind: 'shelf', wide, body: Bodies.rectangle(x, top + 7, wide, 14, { isStatic: true, friction: 0.7 }) }),
    durian: (x, from) => void add({ kind: 'durian', low: from === FLOOR, body: Bodies.circle(x, from - ROUND, ROUND, { friction: 0.8, frictionStatic: 1, density: 0.001, restitution: 0.1 }) }),
  };

  const load = () => {
    engine = Engine.create({ positionIterations: 10, velocityIterations: 8 });
    engine.gravity.scale = 0.001;
    const floor = Bodies.rectangle(300, FLOOR + 60, 1400, 120, { isStatic: true, friction: 0.9 });
    Composite.add(engine.world, floor);
    things = [];
    flown = [];
    path = [];
    earlier = [];
    aim = { x: 0, y: 0 };
    grip = won = null;
    live = false;
    quiet = 0;
    hopped = seen = stage.time;
    queue = [...LEVELS[level]!.fruit];
    ready = queue.shift()!;
    LEVELS[level]!.build(builder);
    Events.on(engine, 'collisionStart', ({ pairs }) => {
      for (const { bodyA, bodyB, collision } of pairs) {
        const hard = Math.abs((bodyA.velocity.x - bodyB.velocity.x) * collision.normal.x + (bodyA.velocity.y - bodyB.velocity.y) * collision.normal.y);
        for (const [mine, other] of [[bodyA, bodyB], [bodyB, bodyA]] as const) {
          const one = things.find(t => t.body === mine);
          if (one?.kind === 'fruit' && one.hit === undefined) {
            one.hit = stage.time;
            if (hard <= 3) continue;
            stage.shake(Math.min(7, hard * 0.5));
            burst(mine.position.x, mine.position.y, ['#FFFFFF', '#FFD34E'], 6, 160);
          } else if (one?.kind === 'durian') {
            if (other === floor ? !one.low || hard > 3 : hard > (things.find(t => t.body === other)?.kind === 'fruit' ? 1.6 : 2.6)) one.out = true;
          }
        }
      }
    });
  };

  /** From the finger to the throw: the further back, the harder. */
  const pulled = () => {
    const far = Math.hypot(aim.x, aim.y);
    const part = Math.min(1, PULL / (far || 1));
    return { x: aim.x * part, y: aim.y * part, far: Math.min(PULL, far) };
  };
  const speedOf = (p: Spot) => ({ x: (-p.x / PULL) * FAST, y: (-p.y / PULL) * FAST });
  const toss = (id: Fruit, x: number, y: number, v: Spot, r: number, split: boolean) => {
    const body = Bodies.circle(x, y, r, { friction: 0.5, frictionAir: 0, density: 0.0065, restitution: 0.25 });
    // Matter.js counts in sixtieths of a second
    Matter.Body.setVelocity(body, { x: v.x / 60, y: v.y / 60 });
    return add<Thrown>({ kind: 'fruit', id, r, split, body });
  };
  const fire = () => {
    const p = pulled();
    if (!ready || won !== null || p.far < LEAST) return false;
    flown = [toss(ready, SX + p.x, SY + p.y, speedOf(p), 21, false)];
    ready = null;
    aim = { x: 0, y: 0 };
    live = true;
    quiet = 0;
    earlier = path;
    path = [];
    burst(SX, SY, ['#FFFFFF'], 5, 120);
    return true;
  };
  const grapes = () => flown.find(f => f.id === 'grapes' && !f.split && f.hit === undefined && !f.gone);
  const split = (bunch: Thrown) => {
    const { x, y } = bunch.body.position;
    const v = { x: bunch.body.velocity.x * 60, y: bunch.body.velocity.y * 60 };
    drop(bunch);
    burst(x, y, ['#7A56C8', '#AE92EA', '#FFFFFF'], 12, 220);
    flown = [-0.2, 0, 0.2].map((a, i) => toss('grapes', x - Math.sin(a) * 26, y + (i - 1) * 24, { x: v.x * Math.cos(a) - v.y * Math.sin(a), y: v.x * Math.sin(a) + v.y * Math.cos(a) }, 14, true));
  };

  const settle = () => {
    Engine.update(engine, 1000 / 120);
    const first = flown[0];
    if (first && !first.gone && first.hit === undefined && ++beat % 6 === 0) path.push([first.body.position.x, first.body.position.y]);
    for (const t of things) {
      const { x, y } = t.body.position;
      if (t.kind === 'durian' && (t.out || x > 415 || x < -25)) {
        drop(t);
        say(x, y - 26, any(['Nice!', 'Great!', 'Yum!']));
        burst(x, y, ['#94A83C', '#6C7F22', '#FFE9A8'], 18, 300);
        stage.hold(0.05);
        stage.shake(6);
      } else if (x > 450 || x < -70 || y > 900) drop(t);
      else if (t.kind === 'fruit' && t.hit !== undefined && stage.time - t.hit > 2) {
        burst(x, y, ['#FFFFFF'], 6, 110);
        drop(t);
      }
    }
    if (stage.over) return;
    if (won === null && !left()) {
      won = stage.time;
      cleared = level + 1;
      if (cleared === LEVELS.length) stage.end('oranges', { head: 'All clear!', line: `${LEVELS.length} levels` });
      return;
    }
    if (won !== null) return;
    if (flown.length && flown.every(f => f.gone || (f.hit !== undefined && stage.time - f.hit > 0.7))) {
      flown = [];
      hopped = stage.time;
      ready = queue.shift() ?? null;
    }
    const moves = things.some(({ body }) => !body.isStatic && (body.speed > 0.18 || body.angularSpeed > 0.01));
    quiet = moves ? 0 : quiet + 1 / 120;
    if (!ready && !flown.length && (quiet > 0.5 || stage.time - hopped > 12)) {
      stage.end('durian', { head: `Level ${level + 1}`, line: `${left()} ${left() === 1 ? 'durian' : 'durians'} left`, again: 'Try again' });
    } else if (ready && quiet > 0.8) live = false;
  };
  load();

  return {
    score: () => cleared,
    title: () => `Level ${level + 1}`,
    next: () => cleared % LEVELS.length,
    left,
    ready: () => ready !== null && won === null,
    throw(pull) {
      aim = pull;
      return fire();
    },
    // The finger can be anywhere, so that it never covers the fruit
    down(x, y) {
      const bunch = grapes();
      if (bunch) split(bunch);
      else if (ready && won === null) grip = { x, y };
    },
    move(x, y) {
      if (grip) aim = { x: x - grip.x, y: y - grip.y };
    },
    up(taken) {
      if (!grip) return;
      grip = null;
      if (!taken && fire()) return;
      aim = { x: 0, y: 0 };
      // Nothing was thrown yet, so the hand shows it again
      if (!live && queue.length === LEVELS[level]!.fruit.length - 1) stage.touched = false;
    },
    // The arrows pull and the space bar lets go, or splits the grapes
    key(key, down, again) {
      if (key.startsWith('Arrow')) return void (down ? held.add(key) : held.delete(key));
      if (!down || again) return;
      const bunch = grapes();
      if (bunch) split(bunch);
      else fire();
    },
    step(h) {
      if (held.size && ready && won === null) {
        const go = 110 * h;
        aim = pulled();
        aim.x += held.has('ArrowRight') ? go : held.has('ArrowLeft') ? -go : 0;
        aim.y += held.has('ArrowDown') ? go : held.has('ArrowUp') ? -go : 0;
      }
      if (won !== null && !stage.over && stage.time - won > 1.3) {
        level++;
        load();
      }
      if (!live) return;
      // Half as often as the clock, which is fine enough
      skip = !skip;
      if (skip) settle();
    },
    draw(g) {
      box(g, -2000, -20, 4400, stage.high + 40, 0, '#FFC2D4');
      g.save();
      g.translate(0, lift());
      box(g, -2000, FLOOR - 26, 4400, 400, 0, '#FF9DB9');
      for (const [x, y] of path.length ? path : earlier) oval(g, x, y, 3, 3, '#FFFFFF', 0.75);

      // Until the first touch the hand pulls the sling by itself
      const t = stage.time % 2.2;
      const shows = !stage.touched && !stage.over && ready !== null;
      const demo = shows && t < 1.9 ? (1 - Math.cos(Math.min(1, t / 1.3) * Math.PI)) / 2 : 0;
      const p = shows ? { x: -58 * demo, y: 34 * demo, far: 67 * demo } : pulled();
      const hop = clamp((stage.time - hopped) / 0.28, 0, 1);
      const x = ready ? mix(44, SX, hop) + p.x * SHOWN : SX;
      const y = ready ? mix(760, SY, hop) - Math.sin(hop * Math.PI) * 60 + p.y * SHOWN : SY + 6;
      const line = (colour: string, wide: number, draw: () => void) => {
        g.strokeStyle = colour;
        g.lineWidth = wide;
        g.lineCap = g.lineJoin = 'round';
        g.beginPath();
        draw();
        g.stroke();
      };
      const band = (side: number) => line('#F2455B', 8 - (p.far / PULL) * 3, () => {
        g.moveTo(SX + side * 22, SY);
        if (hop < 1) g.lineTo(SX, SY + 6);
        else g.lineTo(x - (p.far ? 12 : 0), y + 4);
      });
      const prong = (side: number) => g.quadraticCurveTo(SX + side * 24, FLOOR - 78, SX + side * 23, SY - 4);
      // Those that wait move up one place while the first hops onto the sling in front of them
      queue.forEach((id, i) => {
        const at = 44 + (i + (ready ? (1 - hop) ** 2 : 0)) * 46;
        oval(g, at, 783, 17, 4, INK, 0.14);
        stage.sprite(g, id, at, 760, 0.4, { cy: 84 });
      });
      oval(g, SX, FLOOR + 3, 34, 7, INK, 0.14);
      line('#8A4B2A', 15, () => {
        g.moveTo(SX, FLOOR - 62);
        prong(1);
      });
      band(1);
      // Only the start of the way it will fly
      if (ready && p.far > LEAST && won === null) {
        const v = speedOf(p);
        for (let i = 1; i < 9; i++) {
          const t = i * 0.045;
          oval(g, SX + p.x + v.x * t, SY + p.y + v.y * t + 500 * t * t, 5 - i * 0.35, 5 - i * 0.35, '#FFFFFF');
        }
      }
      band(-1);
      if (ready) stage.sprite(g, ready, x, y, 0.42, { turn: p.x * 0.006, cy: 84 });
      line('#B5723F', 15, () => {
        g.moveTo(SX, FLOOR - 2);
        g.lineTo(SX, FLOOR - 62);
        prong(-1);
      });

      const grow = clamp((stage.time - seen) / 0.25, 0, 1);
      g.save();
      g.translate(0, FLOOR);
      g.scale(1, grow * (1 + Math.sin(grow * Math.PI) * 0.08));
      g.translate(0, -FLOOR);
      for (const thing of things) {
        const { position: at, angle: turn } = thing.body;
        if (thing.kind === 'box') stage.sprite(g, thing.id, at.x, at.y, ZOOM, { turn, cx: thing.cx, cy: thing.cy });
        else if (thing.kind === 'durian') stage.sprite(g, 'durian', at.x, at.y, 0.45, { turn });
        else if (thing.kind === 'shelf') {
          for (const side of [-44, 44]) box(g, at.x + side - 5, at.y, 10, 30, 5, '#D9A47C');
          box(g, at.x - thing.wide / 2, at.y - 7, thing.wide, 14, 6, '#FFF6E6');
        } else if (thing.kind === 'plank') {
          g.save();
          g.translate(at.x, at.y);
          g.rotate(turn);
          box(g, -thing.wide / 2, -6, thing.wide, 12, 5, '#D9A47C');
          g.restore();
        }
      }
      g.restore();
      for (const { body, ...f } of things) if (f.kind === 'fruit') stage.sprite(g, f.id, body.position.x, body.position.y, f.r / 50, { turn: body.angle, cy: 84 });
      const hand = { turn: -0.12, cx: 34, cy: 14 };
      if (shows) stage.sprite(g, 'hand', x, y + 4, 0.72, hand);
      // The first grapes in the air wait for a tap
      const bunch = level < 3 ? grapes()?.body.position : undefined;
      if (bunch) stage.sprite(g, 'hand', bunch.x + 6, bunch.y + 14 + Math.abs(Math.sin(stage.time * 9)) * 8, 0.6, hand);
      g.restore();
    },
  };
}
