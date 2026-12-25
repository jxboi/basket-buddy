// Coins are little discs that fall, roll and bump into each other inside the jar

export interface Disc {
  x: number;
  y: number;
  px: number;
  py: number;
  turn: number;
}

/** The inside of the jar, open at the top. `round` is the radius of its corners. */
export const JAR = { x: 33, y: 70, w: 198, h: 214, round: 49 };
export const COIN = 16;

/** One disc stands for about five coins, and the jar never looks fuller than it can hold. */
export const discsFor = (coins: number) => Math.min(28, Math.round(coins / 5));
/** How many discs leap out for a receipt. */
export const leapsFor = (coins: number) => Math.max(1, Math.round(coins / 4.5));

export class CoinPile {
  readonly discs: Disc[];

  constructor(count: number) {
    this.discs = Array.from({ length: count }, (_, i) => {
      const x = JAR.x + COIN + 4 + ((i * 41) % (JAR.w - 2 * COIN - 8));
      const y = JAR.y + JAR.h - COIN - Math.floor(i / 5) * COIN * 2;
      return { x, y, px: x, py: y, turn: i * 50 };
    });
    // Shake them down so they are at rest when first seen
    for (let i = 0; i < 420; i++) this.step(i < 240 ? Math.sin(i / 8) * 0.35 : 0, 0.5);
  }

  /** Throws up the highest coins that are still in the jar. */
  leap(count: number) {
    this.discs
      .filter(d => d.y > JAR.y)
      .sort((a, b) => a.y - b.y)
      .slice(0, count)
      .forEach((d, k) => {
        d.px = d.x - (k % 2 ? 1 : -1) * (0.4 + k * 0.15);
        d.py = d.y + 9.2 + (k % 4) * 0.7;
      });
  }

  /** Moves everything a little and returns the fastest speed. */
  step(gx: number, gy: number): number {
    const { discs } = this;
    for (const d of discs) {
      let vx = (d.x - d.px) * 0.988;
      let vy = (d.y - d.py) * 0.988;
      const v = Math.hypot(vx, vy);
      if (v > 14) {
        vx *= 14 / v;
        vy *= 14 / v;
      }
      d.px = d.x;
      d.py = d.y;
      d.x += vx + gx;
      d.y += vy + gy;
      d.turn += vx * 2.2;
    }
    for (let k = 0; k < 7; k++) {
      discs.forEach((a, i) => {
        for (const b of discs.slice(i + 1)) {
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const gap = Math.hypot(dx, dy) || 0.01;
          const over = (COIN * 2 - gap) / 2;
          if (over <= 0) continue;
          a.x -= (dx / gap) * over;
          a.y -= (dy / gap) * over;
          b.x += (dx / gap) * over;
          b.y += (dy / gap) * over;
        }
      });
      discs.forEach(keepIn);
    }
    let fastest = 0;
    for (const d of discs) {
      const v = Math.hypot(d.x - d.px, d.y - d.py);
      if (v < 0.22) {
        d.px += (d.x - d.px) * 0.6;
        d.py += (d.y - d.py) * 0.6;
      }
      fastest = Math.max(fastest, v);
    }
    return fastest;
  }
}

function keepIn(d: Disc) {
  const { x, y, w, h, round } = JAR;
  d.x = Math.max(x + COIN, Math.min(x + w - COIN, d.x));
  d.y = Math.min(y + h - COIN, d.y);
  // The rounded corners at the bottom
  const cx = Math.max(x + round, Math.min(x + w - round, d.x));
  const cy = Math.min(y + h - round, d.y);
  const far = Math.hypot(d.x - cx, d.y - cy);
  if (far > round - COIN && d.x !== cx && d.y !== cy) {
    d.x = cx + ((d.x - cx) / far) * (round - COIN);
    d.y = cy + ((d.y - cy) / far) * (round - COIN);
  }
}
