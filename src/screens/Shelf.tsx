import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { drawingOf } from '../art/Grocery';
import { CrossIcon } from '../art/Icons';
import { TypedFront } from '../art/Shops';
import { shop } from '../data';
import { back, go, isBelow, returnTo } from '../router';
import { amount } from '../savings';
import { forgetShelf, sampleShelf, shelf, whereOf, type Good, type SampleShelf } from '../shelf';
import { LONGEST_LINE, tidy } from '../shopLine';
import { allShops, getState, update, visitNow, visitShop, type State } from '../store';
import { knownShops, TESTER } from '../tester';
import { EarnedTag } from './CoinTag';
import { PickShelf } from './PhotoPicker';
import { ResultList } from './ResultList';
import { MainButton, Screen } from './Screen';
import { Says } from './Trouble';

// Snapping the price labels in a shop: which shop, go close, and what is cheaper elsewhere

const Close = ({ onClick, label = 'Close' }: { onClick(): void; label?: string }) => (
  <button type="button" className="icon-button" aria-label={label} onClick={onClick}><CrossIcon /></button>
);

const sameLine = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
/** The lines from before, the last one first, then those of other testers, and then the shops without a place. */
const linesOf = (state: State, others: string[]) =>
  [...(state.visit?.lines ?? []), ...others, ...allShops(state).map(({ id }) => shop(id).name)].filter((line, i, all) => all.findIndex(other => sameLine(line, other)) === i);

/** The ones with a word that starts like what is typed. */
function suggest(lines: string[], text: string, before: string): string[] {
  const typed = tidy(text).toLowerCase();
  const start = (line: string) => line.startsWith(typed) || line.split(' ').some(word => word.startsWith(typed));
  return lines.filter(line => !sameLine(line, typed) && (!typed || sameLine(typed, before) || start(line.toLowerCase())));
}

export function ShelfShop() {
  const [before] = useState(() => visitNow(getState())?.line ?? '');
  const [text, setText] = useState(before);
  const [others, setOthers] = useState<string[]>([]);
  const field = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const lines = linesOf(getState(), others);
  const found = suggest(lines, text, before);
  const line = tidy(text);
  const ready = /[\p{L}\p{N}]/u.test(line);
  useLayoutEffect(() => {
    field.current!.focus({ preventScroll: true });
    field.current!.select();
  }, []);
  useEffect(() => {
    if (!TESTER) return;
    const left = new AbortController();
    knownShops(left.signal).then(shops => left.signal.aborted || setOthers(shops));
    return () => left.abort();
  }, []);
  useLayoutEffect(() => {
    // Only whole rows that can be seen stay in reach
    const el = box.current!;
    el.scrollLeft = 0;
    for (const one of el.children as Iterable<HTMLElement> & HTMLCollection) one.style.visibility = one.offsetTop - el.offsetTop + one.offsetHeight > el.clientHeight + 1 ? 'hidden' : '';
  }, [found.join('\n')]);
  const next = () => {
    if (!ready) return field.current!.focus({ preventScroll: true });
    update(state => visitShop(state, lines.find(known => sameLine(known, line)) ?? line));
    field.current!.blur();
    if (isBelow('shelf')) returnTo('shelf');
    else go('shelf', { replace: true });
  };
  return (
    <Screen name="shelf-shop floor" label="Which shop?">
      <Close onClick={() => back('')} />
      <div className="top"><h1>Which shop?</h1></div>
      {/* A tap on a suggestion or beside the field leaves the keyboard up */}
      <div className="form" onMouseDown={e => (e.target as Element).tagName !== 'INPUT' && e.preventDefault()}>
        <input
          ref={field} type="text" autoComplete="off" autoCorrect="off" autoCapitalize="words" spellCheck={false} enterKeyHint="next" maxLength={LONGEST_LINE}
          aria-label="Shop and place" placeholder="Popular bookstore at Bedok Mall" value={text} onChange={e => setText(e.target.value.slice(0, LONGEST_LINE))}
          onKeyDown={e => {
            if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
            e.preventDefault();
            next();
          }}
        />
        <div ref={box} className="known" role="group" aria-label="Shops I know">
          {found.map(line => <button key={line} type="button" onClick={() => setText(line)}>{line}</button>)}
        </div>
        <button type="button" className="main-button" aria-disabled={!ready} onClick={next}>Next</button>
      </div>
      <svg className="front" aria-hidden="true" viewBox="0 46 276 274" fill="none"><TypedFront {...whereOf(text)} /></svg>
    </Screen>
  );
}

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

/** Close photos have names that can be read, and the shop stays in view so that nobody forgets to change it. */
export function ShelfClose() {
  const pick = useContext(PickShelf);
  const [line] = useState(() => visitNow(getState())?.line ?? '');
  return (
    <Screen name="shelf-close" label="Snap a shelf">
      <Close onClick={() => returnTo('')} />
      <h1>Go close</h1>
      <CloseUp shelf={sampleShelf(line, getState())} />
      <MainButton onClick={() => pick(line)}>Snap the shelf</MainButton>
      <button type="button" className="shop-line" aria-label={`${line}. Change the shop`} onClick={() => go('shelf-shop')}>{line} <u>Change</u></button>
    </Screen>
  );
}

/** A drawn shelf stands in for the camera, for everybody without an invite. */
export function ShelfCamera() {
  const [{ goods, cols }] = useState(() => sampleShelf(visitNow(getState())?.line ?? '', getState()));
  const wide = 390 / cols;
  return (
    <Screen name="camera" label="Camera">
      <Close label="Close camera" onClick={() => back('shelf')} />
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
        <button type="button" className="shutter" aria-label="Take photo" onClick={() => go('shelf-loading', { replace: true })}><i /></button>
      </div>
    </Screen>
  );
}

/** What is cheaper at another shop, while there is still time to put it back. It is gone once it is closed. */
export function ShelfAnswer() {
  const [result] = useState(() => shelf.result!);
  const { tips, added, coins } = result;
  const words = added ? `${added} ${added === 1 ? 'price' : 'prices'} added` : 'No new prices';
  const top = (
    <>
      <Close onClick={() => returnTo('', forgetShelf)} />
      {coins > 0 && <EarnedTag coins={coins} from="shelf" />}
    </>
  );
  const next = <MainButton onClick={() => returnTo('shelf', forgetShelf)}>Snap the next shelf</MainButton>;
  if (!tips.length) return <Screen name={`question trouble items floor shelf-answer${coins ? '' : ' no-coins'}`} label={words}>{top}<Says title={words} holds={result.holds ?? 'label'} asking={false} />{next}</Screen>;
  return (
    <Screen name={`items floor shelf-answer${coins ? '' : ' no-coins'}`} label="What's cheaper">
      {top}
      <ResultList from={result.shop} result={{ paid: 0, items: tips, rest: [] }} printing added={words} />
      {next}
    </Screen>
  );
}
