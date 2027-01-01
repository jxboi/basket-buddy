// What the five game mock-ups share: the clock, the finger, the pictures, the score and the card at the end.
// For looking and playing only: do not build the app on this. The pictures are in game-art.js.
const W = 390, H = 844, INK = '#4A1030', TAU = Math.PI * 2;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const any = list => list[Math.floor(Math.random() * list.length)];
const shuffle = list => { for (let i = list.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [list[i], list[k]] = [list[k], list[i]]; } return list; };
// The balance, the prizes and the animal in use travel in the address, so the coin jar is the same on the way back
const bag = location.hash, PET = new URLSearchParams(bag.slice(1)).get('pet') || 'dog';

// Each drawing is turned into a picture once, because that is much quicker to move about
const pictures = {};
const picture = (key, body, view) => new Promise(done => {
  const [x, y, w, h] = view, img = new Image();
  img.onload = () => { const c = document.createElement('canvas'); c.width = w * 4; c.height = h * 4; c.getContext('2d').drawImage(img, 0, 0, w * 4, h * 4); pictures[key] = { c, x, y, w, h }; done(); };
  img.onerror = done;
  img.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * 4}" height="${h * 4}" viewBox="${view.join(' ')}" fill="none">${body}</svg>`);
});
// Groceries are drawn on a sheet of 120 by 140. (cx, cy) is the point on it that lands on (x, y)
function sprite(g, key, x, y, zoom, turn = 0, cx = 60, cy = 80, sx = 1, sy = 1) {
  const p = pictures[key];
  if (!p) return;
  g.save(); g.translate(x, y); g.rotate(turn); g.scale(zoom * sx, zoom * sy);
  g.drawImage(p.c, p.x - cx, p.y - cy, p.w, p.h); g.restore();
}
const box = (g, x, y, w, h, r, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const oval = (g, x, y, rx, ry, fill, a = 1) => { g.globalAlpha = a; g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); g.globalAlpha = 1; };
const words = (g, text, x, y, size, fill = INK, weight = 700) => { g.fillStyle = fill; g.font = `${weight} ${size}px Fredoka, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y); };

const BASKET = `<path d="M54 218C54 90 286 90 286 218" stroke="#C22A45" stroke-width="15" stroke-linecap="round"/><path d="M38 222Q42 199 66 199H274Q298 199 302 222V230H38Z" fill="#A81C38"/>`;
const BASKET_FRONT = sad => `<path d="M38 228H302L285 376Q281 408 249 408H91Q59 408 55 376Z" fill="#F2455B"/><path d="M40 238H300L298.5 251H41.5Z" fill="#DF374E"/><rect x="22" y="207" width="296" height="37" rx="18.5" fill="#FF6B7D"/>${sad
  ? '<path d="M110 292L134 304L110 316M230 292L206 304L230 316" stroke="#4A1030" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="170" cy="350" rx="15" ry="17" fill="#4A1030"/>'
  : '<ellipse cx="124" cy="302" rx="11" ry="15.5" fill="#4A1030"/><circle cx="127.500" cy="296" r="4.500" fill="#fff"/><ellipse cx="216" cy="302" rx="11" ry="15.5" fill="#4A1030"/><circle cx="219.500" cy="296" r="4.500" fill="#fff"/><path d="M141 334Q170 342 199 334C204 333 206 337 205 341C200 360 186 369 170 369C154 369 140 360 135 341C134 337 136 333 141 334Z" fill="#4A1030"/><path d="M149 360Q170 344 191 360Q183 369 170 369Q157 369 149 360Z" fill="#FF9DB9"/>'}<ellipse cx="92" cy="334" rx="15" ry="11" fill="#FF8795"/><ellipse cx="248" cy="334" rx="15" ry="11" fill="#FF8795"/>`;
const HAND = '<path d="M34 12Q42 12 42 21V50L66 54Q80 57 78 72L74 92Q71 108 54 108H42Q32 108 26 99L10 73Q7 65 14 62Q20 60 26 67V21Q26 12 34 12Z" fill="#fff" stroke="#4A1030" stroke-width="5" stroke-linejoin="round"/>';

// A small world that every game runs in
function play(game) {
  document.body.innerHTML = `<main><canvas aria-label="${game.name}" role="img" tabindex="0"></canvas>
<a class="back" href="49-mini-games.html${bag}" aria-label="Back"><svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></a>
<h1 aria-live="polite"></h1><div class="end" hidden><div role="dialog" aria-label="${game.name}"><svg aria-hidden="true" width="112" height="130" viewBox="0 0 120 140" fill="none"></svg><p class="big"></p><p class="best"></p><button type="button">Play again</button><a href="49-mini-games.html${bag}">Done</a></div></div></main>`;
  const q = s => document.querySelector(s), canvas = q('canvas'), g = canvas.getContext('2d'), title = q('h1'), end = q('.end');
  const dots = Math.min(3, devicePixelRatio || 1);
  canvas.width = W * dots; canvas.height = H * dots;
  let ready = false, best = 0, last = 0, left = 0, shown = null, bits = [], pops = [], shake = 0, stop = 0, ended = 0, held = null;
  const stage = {
    time: 0, over: false, touched: false,
    // Crumbs fly where something happened
    burst(x, y, colours, n = 9, force = 210) { if (!calm) for (let i = 0; i < n && bits.length < 70; i++) { const a = Math.random() * TAU, v = force * (.4 + Math.random() * .8); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, r: 3 + Math.random() * 4, t: 0, life: .45 + Math.random() * .3, c: any(colours) }); } },
    pop(x, y, text, size = 30, fill = INK) { pops.push({ x, y, text, size, fill, t: 0 }); if (pops.length > 6) pops.shift(); },
    shake(v) { if (!calm) shake = Math.min(12, Math.max(shake, v)); },
    freeze(s) { if (!calm) stop = Math.max(stop, s); },
    // The card waits a moment, so a tap that was meant for the game does not start the next one
    end({ art, big, line, again = 'Play again', wait = .75 }) {
      if (this.over) return;
      this.over = true; held = null;
      const at = ++ended, score = game.score(), record = score > best && best > 0;
      best = Math.max(best, score);
      setTimeout(() => {
        if (at !== ended) return;
        q('.end svg').innerHTML = ART[art] || ''; q('.big').textContent = big ?? score;
        q('.best').textContent = line ?? (record ? 'Your best yet!' : `Best ${best}`);
        q('.end button').textContent = again; end.hidden = false; end.classList.add('new');
        setTimeout(() => { end.classList.remove('new'); if (!end.hidden) q('.end button').focus({ preventScroll: true }); }, 400);
      }, wait * 1000);
    },
    // A hand shows what to do, until the first touch
    hint(x, y, way) {
      if (this.touched || this.over) return;
      const t = this.time % 1.8 / 1.8, press = way === 'tap' ? (t > .4 && t < .55 ? .86 : 1) : .92;
      const dx = way === 'drag' ? Math.sin(this.time * 2.4) * 74 : 0;
      if (way === 'tap' && t > .45 && t < .85) { g.globalAlpha = 1 - (t - .45) / .4; g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 14 + (t - .45) * 70, 0, TAU); g.stroke(); g.globalAlpha = 1; }
      sprite(g, 'hand', x + dx, y, .72 * press, -.12, 34, 14);
    },
  };
  const start = () => { ended++; bits = []; pops = []; shake = stop = 0; stage.over = false; stage.time = 0; end.hidden = true; game.start(stage); };
  q('.end button').addEventListener('click', () => { if (!end.classList.contains('new')) { start(); canvas.focus({ preventScroll: true }); } });
  const spot = e => { const b = canvas.getBoundingClientRect(); return [(e.clientX - b.left) * W / b.width, (e.clientY - b.top) * H / b.height]; };
  canvas.addEventListener('pointerdown', e => { if (e.button > 0 || held !== null || stage.over || !ready) return; held = e.pointerId; try { canvas.setPointerCapture(held); } catch (err) {} game.down?.(...spot(e)); stage.touched = true; });
  canvas.addEventListener('pointermove', e => { if (stage.over || !ready) return; if (e.pointerId === held || (held === null && e.pointerType === 'mouse')) game.move?.(...spot(e)); });
  const up = e => { if (e.pointerId !== held) return; held = null; if (!stage.over) game.up?.(...spot(e), e.type === 'pointercancel'); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  // No double-tap zoom and no magnifying glass while playing
  canvas.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  const KEYS = [' ', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
  const key = (e, down) => { if (!KEYS.includes(e.key) || e.target.closest('a, button') || stage.over || !ready) return; e.preventDefault(); if (down && !e.repeat) stage.touched = true; game.key?.(e.key, down, e.repeat); };
  addEventListener('keydown', e => key(e, true)); addEventListener('keyup', e => key(e, false));

  const STEP = 1 / 240;
  const frame = now => {
    // Slow frames are caught up with. After a pause, such as another app, the game goes on where it was
    const dt = last ? (now - last > 400 ? 0 : (now - last) / 1000) : 0;
    last = now;
    stop = Math.max(0, stop - dt);
    if (!stop) left += dt;
    while (left >= STEP) { left -= STEP; stage.time += STEP; game.step(STEP); }
    for (const b of bits) { b.t += dt; b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
    bits = bits.filter(b => b.t < b.life);
    for (const p of pops) p.t += dt;
    pops = pops.filter(p => p.t < .9);
    shake *= Math.pow(.002, dt);
    g.setTransform(dots, 0, 0, dots, 0, 0);
    if (shake > .2) { g.translate(W / 2, H / 2); g.rotate((Math.random() - .5) * shake * .0016); g.translate(-W / 2 + (Math.random() - .5) * shake, -H / 2 + (Math.random() - .5) * shake); }
    game.draw(g);
    for (const b of bits) oval(g, b.x, b.y, b.r * (1 - b.t / b.life), b.r * (1 - b.t / b.life), b.c);
    for (const p of pops) { const s = Math.min(1, p.t / .1); g.globalAlpha = p.t > .5 ? 1 - (p.t - .5) / .4 : 1; words(g, p.text, clamp(p.x, 40, 350), p.y - p.t * 46, p.size * (.6 + .4 * s), p.fill); g.globalAlpha = 1; }
    const say = game.title?.() ?? String(game.score());
    if (say !== shown) { title.textContent = shown = say; title.classList.remove('hop'); void title.offsetWidth; title.classList.add('hop'); }
    document.documentElement.style.setProperty('--ink', game.ink?.() ?? INK);
    requestAnimationFrame(frame);
  };
  const wide = [-10, -14, 140, 166];
  Promise.all([...game.art.map(k => picture(k, ART[k], wide)), picture('hand', HAND, [0, 4, 90, 112]), ...(game.extra || []).map(([k, s, v]) => picture(k, s, v)), document.fonts.load('700 30px Fredoka').catch(() => {})]).then(() => { ready = true; start(); requestAnimationFrame(frame); });
  if (/[?&]test/.test(location.search)) window.stage = stage;
}
