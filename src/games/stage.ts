import type { PictureId } from '../data';
import { calm } from '../motion';

// What the games share: the clock, the finger, the pictures and the crumbs. A game draws on a strip
// that is 390 wide and as high as the phone allows, in the design pixels of the mock-ups.

export const WIDE = 390;
export const INK = '#4A1030';
const TAU = Math.PI * 2;
/** The height of the smallest phone. What a taller one has to spare is above this. */
const LOW = 690;

export const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const any = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;
export function shuffled<T>(list: readonly T[]): T[] {
  const all = [...list];
  for (let i = all.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1));
    [all[i], all[k]] = [all[k]!, all[i]!];
  }
  return all;
}

type Pen = CanvasRenderingContext2D;
export type SpriteId = PictureId | 'basket back' | 'basket front' | 'basket hurt' | 'hand' | `cut ${PictureId}`;
/** A drawing as a picture, with the part of its sheet that it shows. Moving a picture is much quicker than drawing it again. */
export interface Sprite {
  picture: CanvasImageSource;
  x: number;
  y: number;
  w: number;
  h: number;
}
interface Put {
  turn?: number;
  /** The point of the sheet that lands on x and y. */
  cx?: number;
  cy?: number;
  sx?: number;
  sy?: number;
}

/** What the card says at the end, in place of the score, the best one and "Play again". */
export interface Card {
  head: string;
  line: string;
  again?: string;
}

/** What a game can ask of the stage. */
export interface Stage {
  /** Seconds since this round began. */
  time: number;
  /** From top to bottom, in design pixels. */
  high: number;
  over: boolean;
  /** Somebody has played already, so the hand that shows how is gone. */
  touched: boolean;
  /** The best score so far. */
  best: number;
  burst(x: number, y: number, colours: string[], count?: number, force?: number): void;
  say(x: number, y: number, words: string, ink?: string): void;
  shake(force: number): void;
  /** Holds everything for a moment, so that a hit can be felt. */
  hold(seconds: number): void;
  /** Ends the round. The card comes a moment later, or `after` more seconds. It shows the score, or the words of `card`. */
  end(art: PictureId, after?: number, card?: Card): void;
  sprite(g: Pen, id: SpriteId, x: number, y: number, zoom: number, put?: Put): void;
  hint(g: Pen, x: number, y: number, way: 'drag' | 'tap'): void;
  /** From where to where a grocery reaches along a line through its middle, on its sheet. */
  across(id: SpriteId, turn: number): [from: number, to: number];
}

export interface Game {
  score(): number;
  /** What stands at the top in place of the score. */
  title?(): string;
  /** Where the next round goes on, for a game with levels. */
  next?(): number;
  /** The colour of the score and the back arrow. */
  ink?(): string;
  step(seconds: number): void;
  draw(g: Pen): void;
  down?(x: number, y: number): void;
  move?(x: number, y: number): void;
  /** The finger is lifted, or the phone took it away. */
  up?(taken: boolean): void;
  key?(key: string, down: boolean, again: boolean): void;
}

export const box = (g: Pen, x: number, y: number, w: number, h: number, r: number, fill: string) => {
  g.fillStyle = fill;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
};
export const oval = (g: Pen, x: number, y: number, rx: number, ry: number, fill: string, alpha = 1) => {
  g.globalAlpha = alpha;
  g.fillStyle = fill;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, TAU);
  g.fill();
  g.globalAlpha = 1;
};

const KEYS = [' ', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
const STEP = 1 / 240;

interface Hooks {
  onScore(score: number): void;
  onTitle(title: string): void;
  onInk(ink: string): void;
  onEnd(score: number, art: PictureId, after: number, card?: Card): void;
}

/** Runs a game on a canvas until `stop`. `again` starts a new round. */
export function runGame(canvas: HTMLCanvasElement, sprites: Map<SpriteId, Sprite>, make: (stage: Stage, from?: number) => Game, best: number, { onScore, onTitle, onInk, onEnd }: Hooks) {
  const g = canvas.getContext('2d')!;
  const still = calm();
  const masks = new Map<SpriteId, Uint8ClampedArray>();
  let crumbs: { x: number; y: number; vx: number; vy: number; r: number; t: number; life: number; fill: string }[] = [];
  let words: { x: number; y: number; text: string; ink: string; t: number }[] = [];
  let shaking = 0;
  let held = 0;
  let last = 0;
  let left = 0;
  let scale = 1;
  let side = 0;
  let finger: number | null = null;
  let shown = -1;
  let titled = '';
  let inked = '';
  let frame = 0;

  const stage: Stage = {
    time: 0, high: LOW, over: false, touched: false, best,
    burst(x, y, colours, count = 9, force = 210) {
      for (let i = 0; !still && i < count && crumbs.length < 70; i++) {
        const way = Math.random() * TAU;
        const speed = force * (0.4 + Math.random() * 0.8);
        crumbs.push({ x, y, vx: Math.cos(way) * speed, vy: Math.sin(way) * speed - 90, r: 3 + Math.random() * 4, t: 0, life: 0.45 + Math.random() * 0.3, fill: any(colours) });
      }
    },
    say: (x, y, text, ink = INK) => void words.push({ x, y, text, ink, t: 0 }),
    shake: force => void (shaking = still ? 0 : Math.max(shaking, force)),
    hold: seconds => void (held = still ? 0 : Math.max(held, seconds)),
    end(art, after = 0, card) {
      if (this.over) return;
      this.over = true;
      finger = null;
      this.best = Math.max(this.best, game.score());
      onEnd(game.score(), art, after, card);
    },
    sprite(g, id, x, y, zoom, { turn = 0, cx = 60, cy = 80, sx = 1, sy = 1 } = {}) {
      const s = sprites.get(id);
      if (!s) return;
      g.save();
      g.translate(x, y);
      g.rotate(turn);
      g.scale(zoom * sx, zoom * sy);
      g.drawImage(s.picture, s.x - cx, s.y - cy, s.w, s.h);
      g.restore();
    },
    hint(g, x, y, way) {
      if (this.touched || this.over) return;
      const t = (this.time % 1.8) / 1.8;
      const press = way === 'drag' ? 0.92 : t > 0.4 && t < 0.55 ? 0.86 : 1;
      if (way === 'tap' && t > 0.45 && t < 0.85) {
        g.globalAlpha = 1 - (t - 0.45) / 0.4;
        g.strokeStyle = '#FFFFFF';
        g.lineWidth = 5;
        g.beginPath();
        g.arc(x, y, 14 + (t - 0.45) * 70, 0, TAU);
        g.stroke();
        g.globalAlpha = 1;
      }
      this.sprite(g, 'hand', x + (way === 'drag' ? Math.sin(this.time * 2.4) * 74 : 0), y, 0.72 * press, { turn: -0.12, cx: 34, cy: 14 });
    },
    across(id, turn) {
      const s = sprites.get(id);
      if (!s) return [-40, 40];
      let mask = masks.get(id);
      if (!mask) {
        const small = document.createElement('canvas');
        small.width = s.w;
        small.height = s.h;
        const pen = small.getContext('2d')!;
        pen.drawImage(s.picture, 0, 0, s.w, s.h);
        masks.set(id, (mask = pen.getImageData(0, 0, s.w, s.h).data));
      }
      let [from, to] = [0, 0];
      for (let d = -75; d <= 75; d++) {
        const x = Math.round(60 - s.x + Math.cos(turn) * d);
        const y = Math.round(80 - s.y + Math.sin(turn) * d);
        if (x < 0 || y < 0 || x >= s.w || y >= s.h || mask[(y * s.w + x) * 4 + 3]! < 90) continue;
        from = Math.min(from, d);
        to = Math.max(to, d);
      }
      return [from, to];
    },
  };

  const measure = () => {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    const dots = Math.min(3, devicePixelRatio || 1);
    // The same as --u on every other screen
    const unit = Math.min(clientWidth / WIDE, clientHeight / LOW);
    canvas.width = clientWidth * dots;
    canvas.height = clientHeight * dots;
    scale = unit * dots;
    side = (clientWidth / unit - WIDE) / 2;
    stage.high = clientHeight / unit;
  };
  measure();
  const watch = new ResizeObserver(measure);
  watch.observe(canvas);
  let game = make(stage);

  const tick = (now: number) => {
    // A slow picture is caught up with. After a pause, as for another app, the game goes on where it was
    const dt = last && now - last < 400 ? (now - last) / 1000 : 0;
    last = now;
    if (held > 0) held -= dt;
    else left += dt;
    while (left >= STEP) {
      left -= STEP;
      stage.time += STEP;
      game.step(STEP);
    }
    for (const c of crumbs) {
      c.t += dt;
      c.vy += 900 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
    }
    crumbs = crumbs.filter(c => c.t < c.life);
    for (const w of words) w.t += dt;
    words = words.filter(w => w.t < 0.9);
    shaking *= 0.002 ** dt;

    g.setTransform(scale, 0, 0, scale, side * scale, 0);
    if (shaking > 0.2) g.translate((Math.random() - 0.5) * shaking, (Math.random() - 0.5) * shaking);
    // Games paint their ground wider than this strip, for a screen that is wide
    game.draw(g);
    for (const c of crumbs) oval(g, c.x, c.y, c.r * (1 - c.t / c.life), c.r * (1 - c.t / c.life), c.fill);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const w of words) {
      g.globalAlpha = w.t > 0.5 ? Math.max(0, 1 - (w.t - 0.5) / 0.4) : 1;
      g.fillStyle = w.ink;
      g.font = `700 ${30 * (0.6 + 0.4 * Math.min(1, w.t / 0.1))}px Fredoka, sans-serif`;
      const half = g.measureText(w.text).width / 2 + 16;
      g.fillText(w.text, clamp(w.x, half, WIDE - half), w.y - w.t * 46);
    }
    g.globalAlpha = 1;

    if (game.score() !== shown) onScore((shown = game.score()));
    const title = game.title?.() ?? String(shown);
    if (title !== titled) onTitle((titled = title));
    const ink = game.ink?.() ?? INK;
    if (ink !== inked) onInk((inked = ink));
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);

  const at = (e: PointerEvent): [x: number, y: number] => {
    const { left, top, width } = canvas.getBoundingClientRect();
    const zoom = canvas.width / width / scale;
    return [(e.clientX - left) * zoom - side, (e.clientY - top) * zoom];
  };
  const press = (e: PointerEvent) => {
    if (e.button > 0 || finger !== null || stage.over) return;
    finger = e.pointerId;
    canvas.setPointerCapture(finger);
    stage.touched = true;
    game.down?.(...at(e));
  };
  const drag = (e: PointerEvent) => {
    if (!stage.over && e.pointerId === finger) game.move?.(...at(e));
  };
  const lift = (e: PointerEvent) => {
    if (e.pointerId !== finger) return;
    finger = null;
    if (!stage.over) game.up?.(e.type === 'pointercancel');
  };
  // Otherwise Safari zooms after two quick taps, and shows its magnifying glass
  const keepStill = (e: Event) => e.preventDefault();
  const key = (e: KeyboardEvent) => {
    if (!KEYS.includes(e.key) || stage.over || (e.target as Element).closest?.('button, a, dialog, .test-control')) return;
    e.preventDefault();
    const down = e.type === 'keydown';
    if (down) stage.touched = true;
    game.key?.(e.key, down, e.repeat);
  };
  canvas.addEventListener('pointerdown', press);
  canvas.addEventListener('pointermove', drag);
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('touchstart', keepStill, { passive: false });
  canvas.addEventListener('contextmenu', keepStill);
  window.addEventListener('keydown', key);
  window.addEventListener('keyup', key);

  return {
    again() {
      crumbs = [];
      words = [];
      shaking = held = left = stage.time = 0;
      stage.over = false;
      game = make(stage, game.next?.());
    },
    stop() {
      cancelAnimationFrame(frame);
      watch.disconnect();
      canvas.removeEventListener('pointerdown', press);
      canvas.removeEventListener('pointermove', drag);
      canvas.removeEventListener('pointerup', lift);
      canvas.removeEventListener('pointercancel', lift);
      canvas.removeEventListener('touchstart', keepStill);
      canvas.removeEventListener('contextmenu', keepStill);
      window.removeEventListener('keydown', key);
      window.removeEventListener('keyup', key);
    },
  };
}
