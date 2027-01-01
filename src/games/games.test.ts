import { describe, expect, it } from 'vitest';
import type { PictureId } from '../data';
import { catchGame } from './catch';
import { chopGame } from './chop';
import { duriansGame, LEVELS } from './durians';
import { clamp, type Stage } from './stage';
import { tips, towerGame } from './tower';

const STEP = 1 / 240;
/** A stage without a screen. */
const quiet = (high = 844, best = 0) => {
  const ends: PictureId[] = [];
  const stage: Stage = {
    time: 0, high, over: false, touched: true, best, across: () => [-40, 40], burst() {}, say() {}, shake() {}, hold() {}, sprite() {}, hint() {},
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
      game.move!(game.aim() + clamp(to - game.aim(), -speed * STEP, speed * STEP), 400);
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
      if (Math.abs(game.off()) < reach) game.down!(195, 400);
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
        game.down!(195, 400);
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
          if (game.score() ? off > 11 && off < 14 : Math.abs(off) < 5) game.down!(195, 400);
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
        if (game.score() ? off > 14 && off < 17 : Math.abs(off) < 5) game.down!(195, 400);
        game.step(STEP);
      }
      expect([stage.over, ends.length]).toEqual([true, 1]);
      expect(game.score()).toBeLessThan(7);
      expect(game.score()).toBeGreaterThan(1);
    });
  });
});

describe('Chop chop!', () => {
  const run = (game: ReturnType<typeof chopGame>, stage: Stage, seconds: number) => {
    for (let i = 0; i < seconds / STEP && !stage.over; i++) {
      stage.time += STEP;
      game.step(STEP);
    }
  };
  /** Cuts the lowest grocery every `rest` seconds, unless a durian is close to it. */
  const play = (high: number, rest: number, seconds: number) => {
    const { stage, ends } = quiet(high);
    const game = chopGame(stage);
    while (!stage.over && stage.time < seconds) {
      run(game, stage, rest);
      const near = game.flying().filter(f => !f.hit && f.y < high - 110);
      const f = near.filter(f => f.id !== 'durian' && !near.some(d => d.id === 'durian' && Math.abs(d.y - f.y) < 45 && Math.abs(d.x - f.x) < 90)).sort((a, b) => b.y - a.y)[0];
      if (!f || stage.over) continue;
      game.down!(f.x - 50, f.y);
      for (let x = -40; x <= 50; x += 10) game.move!(f.x + x, f.y);
      game.up!(false);
    }
    return { game, stage, ends };
  };

  it('waits until the first one is cut, and shows the hand again after a miss', () => {
    const { stage } = quiet();
    const game = chopGame(stage);
    run(game, stage, 10);
    game.down!(20, 700);
    game.move!(300, 700);
    game.up!(false);
    expect([game.score(), game.flying().length, stage.touched]).toEqual([0, 1, false]);
  });

  it('can be kept up by a quick hand, and is over within a minute or so for a slow one', () => {
    const times = (high: number, rest: number) => Array.from({ length: 9 }, () => play(high, rest, 200).stage.time).sort((a, b) => a - b)[4]!;
    for (const high of [690, 844]) expect(times(high, 0.12), String(high)).toBeGreaterThan(40);
    expect(times(844, 0.9)).toBeGreaterThan(8);
    expect(times(844, 0.9)).toBeLessThan(75);
  });

  it('counts three in one swipe double, and two in one swipe once', () => {
    for (const [count, score] of [[2, 2], [3, 6], [4, 8]] as const) {
      const { stage } = quiet();
      const game = chopGame(stage);
      const [first] = game.flying();
      game.flying().splice(0, 1, ...Array.from({ length: count }, (_, i) => ({ ...first!, x: 80 + i * 70, y: 400 })));
      game.down!(20, 400);
      game.move!(380, 400);
      game.up!(false);
      expect(game.score()).toBe(score);
    }
  });

  it('a durian costs one of three, once, and stops the swipe', () => {
    const { stage, ends } = quiet();
    const game = chopGame(stage);
    const [first] = game.flying();
    game.flying().splice(0, 1, { ...first!, id: 'durian', x: 100, y: 400 }, { ...first!, x: 250, y: 400 });
    game.down!(20, 400);
    game.move!(160, 400);
    game.move!(380, 400);
    game.up!(false);
    expect([game.lost(), game.score(), ends]).toEqual([1, 0, []]);
  });

  it('ends at the third that gets away, once', () => {
    const { stage, ends } = quiet();
    const game = chopGame(stage);
    game.key!(' ', true, false);
    expect(game.score()).toBe(1);
    run(game, stage, 60);
    expect([stage.over, game.lost(), ends.length]).toEqual([true, 3, 1]);
  });
});

describe('Durian down!', () => {
  const run = (game: ReturnType<typeof duriansGame>, stage: Stage, until: () => boolean, seconds = 40) => {
    for (let i = 0; i < seconds / STEP && !stage.over && !until(); i++) {
      stage.time += STEP;
      game.step(STEP);
    }
  };
  const aimed = (degrees: number, far: number) => ({ x: -Math.cos((degrees * Math.PI) / 180) * 84 * far, y: Math.sin((degrees * Math.PI) / 180) * 84 * far });
  /** One level with these throws: the angle, the strength, and for grapes the seconds until the tap. */
  const play = (level: number, throws: [number, number, number][]) => {
    const { stage, ends } = quiet();
    const game = duriansGame(stage, level);
    for (const [degrees, far, tap] of throws) {
      run(game, stage, game.ready);
      if (stage.over || !game.throw(aimed(degrees, far))) break;
      const at = stage.time;
      run(game, stage, () => stage.time - at > tap);
      game.down!(0, 0);
      game.up!(true);
    }
    run(game, stage, () => game.score() > level);
    return { game, stage, ends };
  };

  it('every stack stands by itself, and nothing moves before a throw', () => {
    LEVELS.forEach((_, level) => {
      const { stage, ends } = quiet();
      const game = duriansGame(stage, level);
      const all = game.left();
      // Thrown out to the left, so that only the stacks have a say
      game.throw({ x: 84, y: 0 });
      run(game, stage, game.ready, 12);
      expect([game.left(), ends], `level ${level + 1}`).toEqual([all, []]);
    });
  });

  it('every level can be cleared with its throws', () => {
    // A hand that tries a few ways for each throw and keeps the best. The same dice every time.
    let seed = 7;
    const dice = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    LEVELS.forEach(({ fruit }, level) => {
      let solved = false;
      for (let hand = 0; hand < 30 && !solved; hand++) {
        const throws: [number, number, number][] = [];
        while (throws.length < fruit.length && !solved) {
          let best: { left: number; way: [number, number, number] } | null = null;
          for (let i = 0; i < 8 && !solved; i++) {
            const way: [number, number, number] = [-12 + dice() * 75, 0.7 + dice() * 0.3, 0.15 + dice() * 0.3];
            const { game } = play(level, [...throws, way]);
            solved = game.score() > level;
            if (!best || game.left() < best.left) best = { left: game.left(), way };
          }
          throws.push(best!.way);
        }
      }
      expect(solved, `level ${level + 1}`).toBe(true);
    });
  }, 60_000);

  it('ends when the last throw leaves a durian, and the next round is the same level', () => {
    const { game, stage, ends } = play(3, LEVELS[3]!.fruit.map(() => [180, 1, 9]));
    expect([stage.over, ends, game.score(), game.next!()]).toEqual([true, ['durian'], 3, 3]);
  });

  it('goes on after the last level that was cleared, and from the start after all of them', () => {
    expect([0, 2, 6].map(best => duriansGame(quiet(844, best).stage).title!())).toEqual(['Level 1', 'Level 3', 'Level 1']);
  });

  it('a short pull throws nothing', () => {
    const { stage } = quiet();
    const game = duriansGame(stage);
    game.down!(200, 700);
    game.move!(195, 705);
    game.up!(false);
    expect([game.ready(), stage.touched]).toEqual([true, false]);
  });
});
