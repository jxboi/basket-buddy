import { useLayoutEffect, useMemo, useRef, type PointerEvent as Press } from 'react';
import { COIN, CoinPile, discsFor, FOOT, STILL } from '../coinPhysics';
import { TAP, useDrag } from '../drag';
import { calm } from '../motion';

/** The most time between two pictures, in seconds, so that no coin jumps when the phone was busy. */
const LONGEST = 0.034;

/** Tap it, or hold it and shake it. The coins only follow. */
export function Jar({ total }: { total: number }) {
  const pile = useMemo(() => new CoinPile(discsFor(total)), [total]);
  const jar = useRef<SVGSVGElement>(null);
  const layer = useRef<SVGGElement>(null);
  const run = useRef(() => {});
  const drag = useDrag();

  useLayoutEffect(() => {
    let frame = 0;
    let last = 0;
    let still = 0;
    const draw = () => {
      const { x, y, lean, hold } = pile.jar;
      const pose = `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${((lean * 180) / Math.PI).toFixed(2)} ${FOOT.x} ${FOOT.y})`;
      jar.current!.querySelectorAll('.pose').forEach(part => part.setAttribute('transform', pose));
      jar.current!.toggleAttribute('data-rocking', hold !== null || Math.abs(x) > 1.2);
      pile.discs.forEach((d, i) =>
        layer.current!.children[i]!.setAttribute('transform', `translate(${d.x.toFixed(1)} ${d.y.toFixed(1)}) rotate(${d.turn.toFixed(0)})`),
      );
    };
    const next = (time: number) => {
      still = pile.step(last ? Math.min(LONGEST, (time - last) / 1000) : 1 / 60) < STILL ? still + 1 : 0;
      last = time;
      draw();
      frame = still > 20 ? 0 : requestAnimationFrame(next);
    };
    run.current = () => {
      still = 0;
      if (frame) return;
      last = 0;
      frame = requestAnimationFrame(next);
    };
    draw();
    return () => {
      cancelAnimationFrame(frame);
      run.current = () => {};
    };
  }, [pile]);

  const push = (way: 1 | -1) => {
    if (calm()) return;
    pile.push(way);
    run.current();
  };
  const grab = (e: Press<HTMLElement>) => {
    if (calm()) return;
    const box = e.currentTarget.getBoundingClientRect();
    const way = e.clientX < box.left + box.width / 2 ? 1 : -1;
    const unit = jar.current!.getBoundingClientRect().width / 264;
    drag.start(e, {
      onMove(dx, dy) {
        if (!pile.jar.hold && Math.hypot(dx, dy) < TAP) return;
        pile.hold(dx / unit, dy / unit);
        run.current();
      },
      onEnd() {
        pile.letGo();
        run.current();
      },
      onTap: () => push(way),
    });
  };

  return (
    <div className="big-jar">
      <svg ref={jar} role="img" aria-label={total ? `A jar with ${total} coins` : 'An empty jar'} viewBox="0 0 264 308" fill="none">
        <ellipse cx="132" cy="294" rx="105" ry="10" fill="#4A1030" opacity=".15" />
        <g className="pose">
          <g transform="scale(1.1)">
            <rect x="44" y="40" width="152" height="26" rx="13" fill="#D6E9F2" />
            <rect x="20" y="54" width="200" height="214" rx="54" fill="#FFFFFF" />
          </g>
        </g>
        <g ref={layer}>
          {pile.discs.map((_, i) => (
            <g key={i} className="disc">
              <circle r={COIN - 0.75} fill="#FFD34E" stroke="#F2B63B" strokeWidth="1.5" />
              <circle r="7.7" stroke="#F2B63B" strokeWidth="3" />
            </g>
          ))}
        </g>
        <g className="pose">
          <g transform="scale(1.1)" fill="#4A1030">
            <ellipse cx="90" cy="98" rx="8.5" ry="11.5" />
            <ellipse cx="150" cy="98" rx="8.5" ry="11.5" />
            <circle cx="92.5" cy="93.5" r="3.3" fill="#FFFFFF" />
            <circle cx="152.5" cy="93.5" r="3.3" fill="#FFFFFF" />
            <path className="smile" d="M107 111Q120 134 133 111Z" />
            <ellipse className="wow" cx="120" cy="117" rx="9" ry="10" />
          </g>
        </g>
      </svg>
      <button type="button" className="grab" aria-label="Shake the coin jar" onPointerDown={grab} onClick={() => drag.isEcho() || push(1)} />
    </div>
  );
}
