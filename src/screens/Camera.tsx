import { useLayoutEffect, useRef, useState } from 'react';
import { CrossIcon } from '../art/Icons';
import { RECEIPTS, shop } from '../data';
import { back, go, isAt } from '../router';
import { amount, paidTotal } from '../savings';
import { getState, setNextPhoto, snap, update, useApp, type Photo } from '../store';
import { CutOff } from './CameraSheet';
import { Screen } from './Screen';

/** How tall the paper can be between the corners, once it is tilted. */
const TALLEST = 416;
/** On a cut-off photo: how large the paper gets, and how high up it starts. */
const NEAREST = 1.3;
const HIGHEST = 150;

export const SAY: Record<Photo, string> = {
  clear: 'Fit the whole receipt',
  blurred: 'Oops, this bit is blurry',
  'cut off': 'Oops, the end is cut off',
};

/** A picture of the sample receipt stands in for the camera, so nothing asks for permission. */
export function Camera({ cut = false }: { /** The last photo was cut off, and the sheet asks what to do. */ cut?: boolean }) {
  const receipt = RECEIPTS[useApp().inView];
  const { items } = receipt;
  const total = amount(paidTotal(receipt));
  const shopName = shop(receipt.shop).name;
  // Lines sit closer on a long receipt, and paper too tall for the corners is seen from further away
  const line = items.length > 8 ? 25 : 32;
  const rowAt = (i: number) => 78 + i * line;
  const rows = rowAt(items.length - 1);
  const height = rows + 90;
  const scale = Math.min(1, TALLEST / height);
  // The last photo was blurred. Then the camera shows it, with an outline round the part.
  const [blurred, setBlurred] = useState(false);
  const missedAt = useRef(-Infinity);
  const firstBlurred = Math.floor(items.length / 3);
  const blurredCount = Math.max(2, Math.round(items.length * 0.4));
  const isBlurred = (i: number) => blurred && i >= firstBlurred && i < firstBlurred + blurredCount;
  const said = [`Sample receipt from ${shopName}`, ...items.map((item, i) => (isBlurred(i) ? 'a blurred line' : `${item.printed} ${amount(item.paid)}`)), `Total ${total}`];

  // A cut-off photo was taken from too near: the last item and the total are below its edge, which the sheet lies on
  const [asking, setAsking] = useState(cut);
  if (cut && !asking) setAsking(true);
  const view = useRef<SVGSVGElement>(null);
  const [edge, setEdge] = useState(0);
  useLayoutEffect(() => {
    if (!cut) return;
    const el = view.current!;
    const measure = () => {
      const place = el.getScreenCTM()!;
      const page = el.parentElement!;
      const sheet = page.querySelector<HTMLElement>('.from-below')!;
      setEdge((page.getBoundingClientRect().bottom - sheet.offsetHeight - place.f) / place.d);
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, [cut]);
  const seen = rows - line + 11;
  const near = Math.min(NEAREST, (edge - HIGHEST) / seen);
  const place = cut && edge
    ? `translate(195px, ${edge}px) rotate(-3deg) scale(${near}) translate(-114px, ${-seen}px)`
    : `translate(195px, 354px) rotate(-3deg) scale(${scale}) translate(-114px, ${-height / 2}px)`;

  const shutter = useRef<HTMLButtonElement>(null);
  const takePhoto = () => {
    // The second half of a double tap would take the next photo before the first one is seen
    if (performance.now() - missedAt.current < 500) return;
    const { nextPhoto } = getState();
    setBlurred(nextPhoto === 'blurred');
    if (nextPhoto !== 'clear') {
      missedAt.current = performance.now();
      update(s => setNextPhoto(s, 'clear'));
      return nextPhoto === 'cut off' ? go('camera/cut-off') : undefined;
    }
    update(s => snap(s, new Date()));
    go('loading');
  };
  const useIt = () => {
    if (!isAt('camera/cut-off')) return;
    update(s => snap(s, new Date()));
    go('loading', { replace: true });
  };
  return (
    <Screen name={cut ? 'camera cut' : 'camera'} label="Camera">
      <button type="button" className="icon-button" aria-label="Close camera" inert={cut} onClick={() => back('')}>
        <CrossIcon />
      </button>
      <svg ref={view} className="view" role="img" aria-hidden={cut || undefined} aria-label={said.join(', ')} viewBox="42 118 306 460" fill="none">
        <path
          className="corners"
          d="M46 166V148A26 26 0 0 1 72 122H90M300 122H318A26 26 0 0 1 344 148V166M344 530V548A26 26 0 0 1 318 574H300M90 574H72A26 26 0 0 1 46 548V530"
          stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round"
        />
        <g className="paper-photo" style={{ transform: place }} fill="#4A1030" fontSize="16">
          <rect width="228" height={height} rx="3" fill="#FFFFFF" />
          <text x="114" y="45" textAnchor="middle" fontSize="22" fontWeight="600">{shopName}</text>
          {items.map((item, i) => (
            <g key={item.id} className={isBlurred(i) ? 'blurry' : undefined} transform={`translate(0 ${rowAt(i)})`}>
              <text x="20">{item.printed}</text>
              <text x="208" textAnchor="end">{amount(item.paid)}</text>
            </g>
          ))}
          <path d={`M20 ${rows + 22}H208`} stroke="#D9B7C2" strokeWidth="2" strokeDasharray="6 4" />
          <g fontSize="20" fontWeight="600">
            <text x="20" y={rows + 56}>Total</text>
            <text x="208" y={rows + 56} textAnchor="end">{total}</text>
          </g>
          <g className="missing" fill="none" stroke="#4A1030" strokeWidth={3 / scale} strokeDasharray={`${7 / scale} ${7 / scale}`}>
            {blurred && <rect x="8" y={rowAt(firstBlurred) - line + 9} width="212" height={blurredCount * line} rx="12" />}
          </g>
        </g>
      </svg>
      <div className="sheet" inert={cut} aria-hidden={cut || undefined}>
        <h1 aria-live="polite">{SAY[blurred ? 'blurred' : 'clear']}</h1>
        <button ref={shutter} type="button" className="shutter" aria-label="Take photo" onClick={takePhoto}><i /></button>
      </div>
      {asking && <CutOff leaving={!cut} onYes={useIt} onNo={() => back('camera')} onLeft={() => {
        setAsking(false);
        shutter.current?.focus({ preventScroll: true });
      }} />}
    </Screen>
  );
}
