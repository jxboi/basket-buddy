// Real discs in a real jar. Nothing pushes the coins but gravity, the moving walls of the jar and each other.
// Everything is in pixels of the drawing, seconds and radians.

export interface Disc {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** How far it has turned, in degrees, and how fast it turns. */
  turn: number;
  spin: number;
  /** On its way out of the open jar and back in. */
  leaping: boolean;
}

/** The inside of the jar. `round` is the radius of its corners. */
export const JAR = { x: 33, y: 70, w: 198, h: 214, round: 49 };
export const COIN = 16;
/** The jar rocks round this point, a little under its floor. */
export const FOOT = { x: JAR.x + JAR.w / 2, y: JAR.y + JAR.h + 11 };

const GRAVITY = 2600;
const FASTEST = 1500;
/** Small steps, so that a coin never gets through another one or the glass. */
const STEP = 1 / 600;
/** Slower than this, everything lies still. */
export const STILL = 6;

/** One disc stands for about five coins, and the jar never looks fuller than it can hold. */
export const discsFor = (coins: number) => Math.min(28, Math.round(coins / 5));
/** How many discs leap out for a receipt. */
export const leapsFor = (coins: number) => Math.max(1, Math.round(coins / 4.5));

const clamp = (v: number, most: number) => Math.max(-most, Math.min(most, v));

/** Two things that touch: `n` points from `a` to `b`, or into the glass when there is no `b`. */
interface Touch {
  a: Disc;
  b: Disc | null;
  nx: number;
  ny: number;
  over: number;
}

export class CoinPile {
  readonly discs: Disc[];
  /** Where the jar is, how it leans, how fast it moves, and where a finger holds it. */
  readonly jar = { x: 0, y: 0, lean: 0, vx: 0, vy: 0, spin: 0, hold: null as { x: number; y: number } | null };

  constructor(count: number) {
    this.discs = Array.from({ length: count }, (_, i) => ({
      x: JAR.x + COIN + 6 + ((i * 37) % (JAR.w - 2 * COIN - 12)),
      y: JAR.y + 30 + (i % 6) * 5 - Math.floor(i / 5) * COIN * 2.1,
      vx: ((i % 3) - 1) * 30, vy: 0, turn: i * 50, spin: 0, leaping: true,
    }));
    // They fall in and come to rest before they are first seen
    for (let i = 0; i < 1500; i++) this.move(1 / 420);
    for (const d of this.discs) {
      d.leaping = false;
      d.vx = d.vy = d.spin = 0;
    }
  }

  /** Throws up the highest coins that are still in the jar. */
  leap(count: number) {
    this.discs
      .filter(d => !d.leaping)
      .sort((a, b) => a.y - b.y)
      .slice(0, count)
      .forEach((d, k) => {
        d.leaping = true;
        d.vx = (k % 2 ? 1 : -1) * (30 + k * 12);
        d.vy = -(960 + (k % 4) * 55);
      });
  }

  /** A tap: the jar gets a push to the right (1) or to the left (-1) and hops a little. */
  push(way: 1 | -1) {
    const { jar } = this;
    jar.vx = clamp(jar.vx + way * 270, 420);
    jar.spin = clamp(jar.spin + way * 1.5, 2.4);
    if (jar.y > -4) jar.vy = -190;
  }

  /** A finger holds the jar this far from its place. It follows only a little way. */
  hold(x: number, y: number) {
    this.jar.hold = { x: clamp(x, 44), y: Math.max(-50, Math.min(0, y)) };
  }
  letGo() {
    this.jar.hold = null;
  }

  /** Lets time pass, and returns how fast the fastest thing still is. */
  step(seconds: number): number {
    const steps = Math.max(1, Math.round(seconds / STEP));
    for (let i = 0; i < steps; i++) this.move(seconds / steps);
    const { jar } = this;
    if (jar.hold) return Infinity;
    return Math.max(Math.abs(jar.vx), Math.abs(jar.x) * 9, Math.abs(jar.spin) * 60, Math.abs(jar.y) * 9, ...this.discs.map(d => Math.hypot(d.vx, d.vy)));
  }

  /** The jar hangs on a spring, a stiffer one while a finger holds it. */
  private moveJar(h: number) {
    const { jar } = this;
    const { hold } = jar;
    const [pull, drag] = hold ? [2000, 80] : [510, 7.5];
    jar.vx += (-(jar.x - (hold?.x ?? 0)) * pull - jar.vx * drag) * h;
    jar.x += jar.vx * h;
    jar.spin += (-(jar.lean - (hold ? clamp(jar.vx * 0.00016, 0.1) : 0)) * 560 - jar.spin * 9) * h;
    jar.lean += jar.spin * h;
    jar.vy += (hold ? -(jar.y - hold.y) * pull - jar.vy * drag : GRAVITY) * h;
    jar.y += jar.vy * h;
    if (jar.y > 0) {
      jar.y = 0;
      jar.vy = jar.vy > 60 ? -jar.vy * 0.25 : 0;
    }
  }

  private move(h: number) {
    this.moveJar(h);
    const { discs, jar } = this;
    const before = discs.map(d => {
      d.vy += GRAVITY * h;
      const was = { x: d.x, y: d.y, vx: d.vx, vy: d.vy };
      d.x += d.vx * h;
      d.y += d.vy * h;
      d.turn += (d.spin * h * 180) / Math.PI;
      return was;
    });
    const speed = new Map(discs.map((d, i) => [d, before[i]!]));

    const touches: Touch[] = [];
    for (let round = 0; round < 3; round++) {
      for (let i = 0; i < discs.length; i++) {
        for (let k = i + 1; k < discs.length; k++) {
          const a = discs[i]!;
          const b = discs[k]!;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const square = dx * dx + dy * dy;
          if (square >= 4 * COIN * COIN || !square) continue;
          const far = Math.sqrt(square);
          const nx = dx / far;
          const ny = dy / far;
          const over = (2 * COIN - far) / 2;
          a.x -= nx * over;
          a.y -= ny * over;
          b.x += nx * over;
          b.y += ny * over;
          if (!round) touches.push({ a, b, nx, ny, over });
        }
      }
      for (const a of discs) {
        const glass = this.glass(a);
        if (!glass) continue;
        a.x -= glass.nx * glass.over;
        a.y -= glass.ny * glass.over;
        if (!round) touches.push({ a, b: null, ...glass });
      }
    }
    discs.forEach((d, i) => {
      d.vx = (d.x - before[i]!.x) / h;
      d.vy = (d.y - before[i]!.y) / h;
    });

    // Bounce a little, rub a little, and turn while rubbing
    for (const { a, b, nx, ny, over } of touches) {
      const wall = b ?? { vx: jar.vx - jar.spin * (a.y + ny * COIN - FOOT.y - jar.y), vy: jar.vy + jar.spin * (a.x + nx * COIN - FOOT.x - jar.x), spin: 0 };
      const was = speed.get(a)!;
      const wallWas = b ? speed.get(b)! : wall;
      const share = b ? 0.5 : 1;
      const hit = (was.vx - wallWas.vx) * nx + (was.vy - wallWas.vy) * ny;
      const now = (a.vx - wall.vx) * nx + (a.vy - wall.vy) * ny;
      const bounce = hit > 90 ? (b ? 0.3 : 0.38) : 0;
      if (now + hit * bounce > 0) {
        const push = (now + hit * bounce) * share;
        a.vx -= nx * push;
        a.vy -= ny * push;
        if (b) {
          b.vx += nx * push;
          b.vy += ny * push;
        }
      }
      const slip = (a.vx - (b ?? wall).vx) * -ny + (a.vy - (b ?? wall).vy) * nx + COIN * (a.spin + wall.spin);
      const most = (b ? 0.22 : 0.3) * (over / h + Math.max(0, hit) * (1 + bounce)) * share;
      const rub = clamp((slip / 3) * share, most);
      a.vx += ny * rub;
      a.vy -= nx * rub;
      a.spin -= (2 * rub) / COIN;
      if (b) {
        b.vx -= ny * rub;
        b.vy += nx * rub;
        b.spin -= (2 * rub) / COIN;
      }
    }
    for (const d of discs) {
      const v = Math.hypot(d.vx, d.vy);
      const slower = 0.9992 * Math.min(1, FASTEST / (v || 1));
      d.vx *= slower;
      d.vy *= slower;
      d.spin *= 0.996;
    }
  }

  /** How far a coin is into the glass and which way that is, or null when it is clear of it. */
  glass(d: Disc): { nx: number; ny: number; over: number } | null {
    const { jar } = this;
    const cos = Math.cos(jar.lean);
    const sin = Math.sin(jar.lean);
    // Where the coin is, seen from the middle of the jar
    const fromX = d.x - FOOT.x - jar.x;
    const fromY = d.y - FOOT.y - jar.y;
    const x = fromX * cos + fromY * sin;
    const y = -fromX * sin + fromY * cos + (FOOT.y - JAR.y - JAR.h / 2);
    if (d.leaping && y > -JAR.h / 2 + COIN + 2 && d.vy > 0) d.leaping = false;
    const wayX = x < 0 ? -1 : 1;
    const wayY = y < 0 ? -1 : 1;
    const outX = Math.abs(x) - (JAR.w / 2 - JAR.round);
    // The jar has no lid for a coin that leaps
    const outY = d.leaping && y < 0 ? -Infinity : Math.abs(y) - (JAR.h / 2 - JAR.round);
    let nx = 0;
    let ny = 0;
    let over: number;
    if (outX > 0 && outY > 0) {
      const far = Math.hypot(outX, outY);
      over = far - JAR.round + COIN;
      nx = (outX / far) * wayX;
      ny = (outY / far) * wayY;
    } else if (outX > outY) {
      over = outX - JAR.round + COIN;
      nx = wayX;
    } else {
      over = outY - JAR.round + COIN;
      ny = wayY;
    }
    return over > 0 ? { nx: nx * cos - ny * sin, ny: nx * sin + ny * cos, over } : null;
  }
}
