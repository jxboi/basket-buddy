import { describe, expect, it } from 'vitest';
import type { PictureId } from '../data';
import { catchGame } from './catch';
import { clamp, type Stage } from './stage';
import { tips, towerGame } from './tower';

const STEP = 1 / 240;
/** A stage without a screen. */
const quiet = (high = 844) => {
  const ends: PictureId[] = [];
  const stage: Stage = {
    time: 0, high, over: false, touched: true, burst() {}, say() {}, shake() {}, hold() {}, sprite() {}, hint() {},
    end(art) {
      this.over = true;
      ends.push(art);
    },
  };
  return { stage, ends };
};

describe('Catch!', () => {
  /** A thumb that goes to the lowest grocery, and out of the way of a durian. */
  const play = (high: number, seconds: number, speed: number) => {
    const { stage, ends } = quiet(high);
    const game = catchGame(stage);
    while (!stage.over && stage.time < seconds) {
      stage.time += STEP;
      const low = game.falling().filter(f => !f.out && f.y < high - 284).sort((a, b) => b.y - a.y)[0];
      const to = !low ? game.aim() : low.id !== 'durian' ? low.x : low.x < 195 ? low.x + 90 : low.x - 90;
      game.move!(game.aim() + clamp(to - game.aim(), -speed * STEP, speed * STEP));
      game.step(STEP);
    }
    return { game, stage, ends };
  };

  it('is never impossible: a perfect thumb keeps up for a minute, on a low and a tall phone', () => {
    for (const high of [690, 844]) expect(play(high, 60, 2000).stage.over, String(high)).toBe(false);
  });

  it('is over within a minute for a slow thumb, and not at once', () => {
    const times = Array.from({ length: 9 }, () => play(844, 120, 250).stage.time).sort((a, b) => a - b);
    expect(times[4]).toBeGreaterThan(8);
    expect(times[4]).toBeLessThan(60);
  });

  it('never lets the basket stay: each grocery falls away from the last, on the screen', () => {
    const { stage } = quiet();
    stage.end = () => {};
    const game = catchGame(stage);
    const at = new Map<object, number>();
    for (let i = 0; i < 60 / STEP; i++) {
      game.step(STEP);
      for (const f of game.falling()) if (!at.has(f) && !f.out) at.set(f, f.x);
    }
    const xs = [...at.values()];
    expect(xs.length).toBeGreaterThan(80);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(46);
    expect(Math.max(...xs)).toBeLessThanOrEqual(344);
    for (let i = 1; i < xs.length; i++) expect(Math.abs(xs[i]! - xs[i - 1]!)).toBeGreaterThan(40);
  });

  it('ends at the third grocery on the floor, once', () => {
    const { game, stage, ends } = play(844, 120, 0);
    expect([stage.over, game.lost(), ends.length]).toEqual([true, 3, 1]);
  });

  it('drops nothing before the first touch', () => {
    const { stage } = quiet();
    stage.touched = false;
    const game = catchGame(stage);
    for (let i = 0; i < 2400; i++) game.step(STEP);
    expect(game.falling()).toEqual([]);
  });
});

describe('Tall tower', () => {
  /** Drops when the next one hangs within `reach` of the middle. */
  const play = (reach: number, most: number) => {
    const { stage, ends } = quiet();
    const game = towerGame(stage);
    while (!stage.over && stage.time < 300 && game.score() < most) {
      stage.time += STEP;
      if (Math.abs(game.off()) < reach) game.down!(195);
      game.step(STEP);
    }
    return { game, stage, ends };
  };

  it('grows as long as they land on the middle', () => {
    const { game, stage } = play(1, 10);
    expect([game.score(), stage.over]).toEqual([10, false]);
  });

  it('ends when one misses', () => {
    const { stage } = quiet();
    const game = towerGame(stage);
    let drops = 0;
    while (!stage.over && stage.time < 60) {
      stage.time += STEP;
      const off = Math.abs(game.off());
      if (drops ? off > 70 : off < 5) {
        game.down!(195);
        drops++;
      }
      game.step(STEP);
    }
    expect([stage.over, game.score()]).toEqual([true, 1]);
  });

  describe('stands as a real tower would', () => {
    const at = (...xs: number[]) => xs.map(x => ({ x, w: 70, top: 70, h: 100 }));

    it('holds one that lies with its middle on the one below, and not further out', () => {
      expect(tips(at(0, 34))).toBeUndefined();
      expect(tips(at(0, 40))).toEqual({ at: 1, way: 1, edge: 35 });
      expect(tips(at(0, -40))).toEqual({ at: 1, way: -1, edge: -35 });
    });

    it('tips a staircase over, though each step alone would hold', () => {
      expect(tips(at(0, -30))).toBeUndefined();
      expect(tips(at(0, -30, -60))).toEqual({ at: 1, way: -1, edge: -35 });
    });

    it('can be balanced again with weight on the other side', () => {
      expect(tips(at(0, 24, 48))).toBeUndefined();
      expect(tips(at(0, 24, 48, 72))).toMatchObject({ at: 1, way: 1 });
      expect(tips(at(0, 24, 48, 20))).toBeUndefined();
    });

    it('has less room on a narrow top', () => {
      expect(tips([{ x: 0, w: 60, top: 34, h: 100 }, { x: 25, w: 70, top: 70, h: 100 }])).toMatchObject({ at: 1, way: 1, edge: 17 });
    });

    it('does not jump as it begins to tip', () => {
      for (let round = 0; round < 40; round++) {
        const { stage } = quiet();
        const game = towerGame(stage);
        const seen = new Map<string, number>();
        const pen = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) as CanvasRenderingContext2D;
        let before = new Map<string, [number, number]>();
        stage.sprite = (_, id, x, y) => void now.set(`${id} ${seen.set(id, (seen.get(id) ?? 0) + 1).get(id)}`, [x, y]);
        let now = new Map<string, [number, number]>();
        const side = round % 2 ? 1 : -1;
        while (!stage.over && stage.time < 60) {
          stage.time += STEP;
          const off = game.off() * side;
          if (game.score() ? off > 11 && off < 14 : Math.abs(off) < 5) game.down!(195);
          before = now;
          now = new Map();
          seen.clear();
          game.step(STEP);
          game.draw(pen);
        }
        expect(stage.over).toBe(true);
        // The middle of a turned one is drawn, and the foot of one that stands
        for (const [id, [x, y]] of now) if (before.has(id)) expect(Math.hypot(x - before.get(id)![0], y - before.get(id)![1]), id).toBeLessThan(75);
      }
    });

    it('a staircase in the game ends it, and only what stood counts', () => {
      const { stage, ends } = quiet();
      const game = towerGame(stage);
      while (!stage.over && stage.time < 60) {
        stage.time += STEP;
        const off = game.off();
        if (game.score() ? off > 14 && off < 17 : Math.abs(off) < 5) game.down!(195);
        game.step(STEP);
      }
      expect([stage.over, ends.length]).toEqual([true, 1]);
      expect(game.score()).toBeLessThan(7);
      expect(game.score()).toBeGreaterThan(1);
    });
  });
});
