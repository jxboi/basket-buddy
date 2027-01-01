import { describe, expect, it } from 'vitest';
import type { PictureId } from '../data';
import { catchGame } from './catch';
import { clamp, type Stage } from './stage';
import { towerGame } from './tower';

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

  it('can be kept up by a quick thumb for two minutes, on a low and a tall phone', () => {
    for (const high of [690, 844]) expect(play(high, 120, 900).game.score(), String(high)).toBeGreaterThan(100);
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
});
