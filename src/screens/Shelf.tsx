import { useContext, useState } from 'react';
import { drawingOf } from '../art/Grocery';
import { CrossIcon } from '../art/Icons';
import { go, returnTo } from '../router';
import { amount } from '../savings';
import { forgetShelf, sampleShelf, shelf, type Good, type SampleShelf } from '../shelf';
import { getState } from '../store';
import { TESTER } from '../tester';
import { EarnedTag } from './CoinTag';
import { PickShelf } from './PhotoPicker';
import { ResultList } from './ResultList';
import { MainButton, Screen } from './Screen';
import { Says } from './Trouble';

// Snapping the price labels in a shop: go close, the photo, and what is cheaper elsewhere. The shop is asked in between, in ShelfWait.tsx

export const Close = ({ onClick, label = 'Close' }: { onClick(): void; label?: string }) => (
  <button type="button" className="icon-button" aria-label={label} onClick={onClick}><CrossIcon /></button>
);

/** The shop that is most likely the next one too. */
const lastLine = () => getState().visit?.line ?? '';

/** One thing on its board, with its price label under it. */
function Spot({ good, x, y, wide, scale }: { good: Good; x: number; y: number; wide: number; scale: number }) {
  const w = Math.min(wide - 7, 66);
  return (
    <>
      <ellipse cx={x} cy={y - 1} rx={44 * scale} ry="3" fill="#4A1030" opacity=".15" />
      <g transform={`translate(${x - 60 * scale} ${y - 137 * scale}) scale(${scale})`}>{drawingOf(good.picture)}</g>
      <rect x={x - w / 2} y={y + 6} width={w} height="33" rx="3" fill="#FFFFFF" />
      <path d={`M${x - w / 2 + 6} ${y + 13}h${w - 16}`} stroke="#D9B7C2" strokeWidth="3" strokeLinecap="round" />
      <text x={x} y={y + 33} textAnchor="middle" fill="#4A1030" fontSize="17" fontWeight="700">{amount(good.cents)}</text>
    </>
  );
}
const Board = ({ y, x, w }: { y: number; x: number; w: number }) => (
  <>
    <rect x={x} y={y} width={w} height="45" fill="#A8683C" />
    <rect x={x} y={y} width={w} height="5" fill="#C98B5E" />
  </>
);

/** What a good photo looks like: two shelves straight on, and labels that are easy to read. */
function CloseUp({ shelf: { goods, cols } }: { shelf: SampleShelf }) {
  const row = (r: number, y: number) => (
    <>
      {/* A bit low, behind the edge of the board, so that every one stands on it */}
      {goods.slice(r * cols, r * cols + 2).map((good, i) => <g key={i} transform={`translate(${28.9 + i * 173} ${y - 127.5}) scale(.96)`}>{drawingOf(good.picture)}</g>)}
      <rect y={y} width="346" height="58" fill="#A8683C" />
      {goods.slice(r * cols, r * cols + 2).map((good, i) => {
        const x = 86.5 + i * 173;
        return (
          <g key={i}>
            <rect x={x - 52} y={y + 10} width="104" height="38" rx="5" fill="#FFFFFF" />
            <text x={x} y={y + 37} textAnchor="middle" fill="#4A1030" fontSize="23" fontWeight="700">{amount(good.cents)}</text>
          </g>
        );
      })}
    </>
  );
  return (
    <svg className="close-up" role="img" aria-label="A photo of two shelves, close enough to read the labels" viewBox="0 0 346 396" fill="none">
      <clipPath id="photo"><rect width="346" height="396" rx="28" /></clipPath>
      <g clipPath="url(#photo)">
        <rect width="346" height="396" fill="#D9A47C" />
        {row(0, 140)}
        {row(1, 338)}
      </g>
    </svg>
  );
}

/** Each time from the opening screen, and after the camera was closed. "Snap the next shelf" opens the camera at once. */
export function ShelfClose() {
  const pick = useContext(PickShelf);
  return (
    <Screen name="shelf-close" label="Snap a shelf">
      <Close onClick={() => returnTo('')} />
      <h1>Go close</h1>
      <CloseUp shelf={sampleShelf(lastLine(), getState())} />
      <MainButton onClick={() => pick('camera')}>Snap the shelf</MainButton>
      {/* The samples have a drawn shelf, and no photos */}
      {TESTER && <button type="button" className="or-shelf" onClick={() => pick('album')}>or <u>pick from my photos</u></button>}
    </Screen>
  );
}

/** What went wrong with the photo, and what a good one looks like. */
export function ShelfFailed({ title, advice, onClose }: { title: string; advice?: string; onClose(): void }) {
  const pick = useContext(PickShelf);
  return (
    <Screen name="shelf-close failed" label={title}>
      <Close onClick={onClose} />
      <h1>{title}</h1>
      {advice && <p>{advice}</p>}
      <CloseUp shelf={sampleShelf(lastLine(), getState())} />
      <MainButton onClick={() => pick('camera')}>Try again</MainButton>
    </Screen>
  );
}

/** A drawn shelf stands in for the camera, for everybody without an invite. */
export function ShelfCamera() {
  const [{ name, goods, cols }] = useState(() => sampleShelf(lastLine(), getState()));
  const wide = 390 / cols;
  return (
    <Screen name="camera" label="Camera">
      <Close label="Close camera" onClick={() => returnTo('shelf')} />
      <svg className="view" role="img" aria-label={`A sample shelf with ${goods.length} price labels`} viewBox="0 -14 390 496" fill="none">
        {[0, 1, 2].map(r => (
          <g key={r}>
            <Board y={100 + r * 150} x={-600} w={1600} />
            {goods.slice(r * cols, (r + 1) * cols).map((good, i) => <Spot key={i} good={good} x={wide * (i + 0.5)} y={100 + r * 150} wide={wide} scale={cols === 6 ? 0.5 : 0.56} />)}
          </g>
        ))}
        <path d="M6 36V15A26 26 0 0 1 32 -11H54M336 -11H358A26 26 0 0 1 384 15V36M384 446V453A26 26 0 0 1 358 479H336M54 479H32A26 26 0 0 1 6 453V446" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
      </svg>
      <div className="sheet only-shutter">
        <button type="button" className="shutter" aria-label="Take photo" onClick={() => {
          shelf.sample = name;
          go('shelf-loading', { replace: true });
        }}><i /></button>
      </div>
    </Screen>
  );
}

/** What is cheaper at another shop, while there is still time to put it back. It is gone once it is closed. */
export function ShelfAnswer() {
  const pick = useContext(PickShelf);
  const [result] = useState(() => shelf.result!);
  const { tips, added, coins } = result;
  const words = added ? `${added} ${added === 1 ? 'price' : 'prices'} added` : 'No new prices';
  const top = (
    <>
      <Close onClick={() => returnTo('', forgetShelf)} />
      {coins > 0 && <EarnedTag coins={coins} from="shelf" />}
    </>
  );
  const next = <MainButton onClick={() => pick('camera')}>Snap the next shelf</MainButton>;
  if (!tips.length) return <Screen name={`question trouble items floor shelf-answer${coins ? '' : ' no-coins'}`} label={words}>{top}<Says title={words} holds={result.holds ?? 'label'} asking={false} />{next}</Screen>;
  return (
    <Screen name={`items floor shelf-answer${coins ? '' : ' no-coins'}`} label="What's cheaper">
      {top}
      <ResultList from={result.shop} result={{ paid: 0, items: tips, rest: [] }} printing added={words} />
      {next}
    </Screen>
  );
}
