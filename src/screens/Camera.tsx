import { useRef, useState } from 'react';
import { CrossIcon } from '../art/Icons';
import { RECEIPTS, shop } from '../data';
import { back, go } from '../router';
import { amount, paidTotal } from '../savings';
import { getState, setNextPhoto, snap, update, useApp, type Photo } from '../store';
import { Screen } from './Screen';

/** How tall the paper can be between the corners, once it is tilted. */
const TALLEST = 416;

export const SAY: Record<Photo, string> = {
  clear: 'Fit the whole receipt',
  blurred: 'Oops, this bit is blurry',
  'cut off': 'Oops, the end is cut off',
};

/** A picture of the sample receipt stands in for the camera, so nothing asks for permission. */
export function Camera() {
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
  // The last photo, when it was a bad one. Then the camera shows it, with an outline round the missing part.
  const [photo, setPhoto] = useState<Photo>('clear');
  const missedAt = useRef(-Infinity);
  const firstBlurred = Math.floor(items.length / 3);
  const blurredCount = Math.max(2, Math.round(items.length * 0.4));
  const isBlurred = (i: number) => photo === 'blurred' && i >= firstBlurred && i < firstBlurred + blurredCount;
  const cut = photo === 'cut off';
  // A cut-off photo ends just under the last item but one, so the last item and the total are gone
  const end = cut ? rows - line + 11 : height;
  const said = [
    `Sample receipt from ${shopName}`,
    ...items.map((item, i) => (isBlurred(i) ? 'a blurred line' : `${item.printed} ${amount(item.paid)}`)).slice(0, cut ? -1 : undefined),
    cut ? 'The end is missing' : `Total ${total}`,
  ];
  const takePhoto = () => {
    // The second half of a double tap would take the next photo before the first one is seen
    if (performance.now() - missedAt.current < 500) return;
    const { nextPhoto } = getState();
    setPhoto(nextPhoto);
    if (nextPhoto !== 'clear') {
      missedAt.current = performance.now();
      return update(s => setNextPhoto(s, 'clear'));
    }
    update(s => snap(s, new Date()));
    go('loading');
  };
  return (
    <Screen name="camera" label="Camera">
      <button type="button" className="icon-button" aria-label="Close camera" onClick={() => back('')}>
        <CrossIcon />
      </button>
      <svg className="view" role="img" aria-label={said.join(', ')} viewBox="42 118 306 460" fill="none">
        <path
          d="M46 166V148A26 26 0 0 1 72 122H90M300 122H318A26 26 0 0 1 344 148V166M344 530V548A26 26 0 0 1 318 574H300M90 574H72A26 26 0 0 1 46 548V530"
          stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round"
        />
        <g className="paper-photo" transform={`translate(195 354) rotate(-3) scale(${scale}) translate(-114 ${-height / 2})`} fill="#4A1030" fontSize="16">
          <rect width="228" height={end} rx="3" fill="#FFFFFF" />
          <text x="114" y="45" textAnchor="middle" fontSize="22" fontWeight="600">{shopName}</text>
          {items.slice(0, cut ? -1 : undefined).map((item, i) => (
            <g key={item.id} className={isBlurred(i) ? 'blurry' : undefined} transform={`translate(0 ${rowAt(i)})`}>
              <text x="20">{item.printed}</text>
              <text x="208" textAnchor="end">{amount(item.paid)}</text>
            </g>
          ))}
          {!cut && (
            <>
              <path d={`M20 ${rows + 22}H208`} stroke="#D9B7C2" strokeWidth="2" strokeDasharray="6 4" />
              <g fontSize="20" fontWeight="600">
                <text x="20" y={rows + 56}>Total</text>
                <text x="208" y={rows + 56} textAnchor="end">{total}</text>
              </g>
            </>
          )}
          <g className="missing" fill="none" stroke="#4A1030" strokeWidth={3 / scale} strokeDasharray={`${7 / scale} ${7 / scale}`}>
            {photo === 'blurred' && <rect x="8" y={rowAt(firstBlurred) - line + 9} width="212" height={blurredCount * line} rx="12" />}
            {cut && <path d={`M1.5 ${end + 8}V${height - 12}q0 10.5 10.5 10.5H216q10.5 0 10.5 -10.5V${end + 8}`} />}
          </g>
        </g>
      </svg>
      <div className="sheet">
        <h1 aria-live="polite">{SAY[photo]}</h1>
        <button type="button" className="shutter" aria-label="Take photo" onClick={takePhoto}><i /></button>
      </div>
    </Screen>
  );
}
