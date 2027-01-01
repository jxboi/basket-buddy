import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ShopFront } from '../art/Shops';
import { forgetPhoto, photo, readPhoto, type Outcome } from '../reading';
import { go, isAt } from '../router';
import type { ShopId } from '../data';
import { forgetShelf, sampleResult, shelf, shelfResult, shopOf } from '../shelf';
import { earnShelf, getState, mustAsk, visitNow, visitShop, snapReal, tripReceipt, update, type State } from '../store';
import { Screen } from './Screen';

// The last shop comes to a stop after 1.7 seconds
const WAIT = 2000;
const next = () => isAt('loading') && go(mustAsk(getState()) ? 'question' : 'items', { replace: true });

/** The first ones that fit the time. The approved picture starts with Sheng Siong. */
const STREET: readonly ShopId[] = ['shengsiong', 'giant', 'coldstorage', 'fairprice', 'donki', 'ustars'];

/** Two shops from the ones that are being compared, or fewer when there are no more. */
function passing(): ShopId[] {
  const state = getState();
  return STREET.filter(id => id !== tripReceipt(state).shop && !state.off.includes(id)).slice(0, 2);
}

/** The next screen for what came back, and what changes with it. */
function arrive(outcome: Outcome) {
  if (!isAt(photo.shelf === undefined ? 'loading' : 'shelf-loading')) return;
  if ('answer' in outcome) {
    const { answer } = outcome;
    const now = new Date();
    const start = (state: State) => snapReal(state, now, answer);
    return go(mustAsk(start(getState())) ? 'question' : 'items', { replace: true, change: () => {
      update(start);
      forgetPhoto();
    } });
  }
  if ('shelf' in outcome) {
    const result = shelfResult(outcome.shelf, getState().off);
    const line = photo.shelf!;
    return go('shelf-answer', { replace: true, change: () => {
      shelf.result = result;
      update(state => visitShop(earnShelf(state, result.coins), line));
      forgetPhoto();
    } });
  }
  if ('invite' in outcome) return go('invite', { replace: true });
  photo.trouble = outcome.trouble;
  go('trouble', { replace: true });
}

const Leg = ({ x, swing }: { x: number; swing: string }) => (
  <g transform={`translate(${x} 176)`}>
    <g className={swing}>
      <path d="M0 0V42" stroke="#4A1030" strokeWidth="10" strokeLinecap="round" />
      <path d="M-6 46Q-6 36 4 36Q22 38 24 50Q24 54 20 54H-2Q-6 54 -6 46Z" fill="#F2455B" />
    </g>
  </g>
);
const Arm = ({ x, swing }: { x: number; swing: string }) => (
  <g transform={`translate(${x} 112)`}>
    <path className={swing} d="M0 0Q2 26 20 30" stroke="#4A1030" strokeWidth="9" strokeLinecap="round" />
  </g>
);

const Passing = ({ shops }: { shops: ShopId[] }) => (
  <svg className="street" aria-hidden="true" viewBox="0 0 780 320" fill="none">
    {/* The last one always stands in the second place, where the street stops */}
    {shops.map((id, i) => <ShopFront key={id} id={id} x={57 + 390 * (2 - shops.length + i)} />)}
  </svg>
);

/** The samples: the answer is always ready, and a tap skips the walk. */
export function Loading() {
  const [shops] = useState(passing);
  useEffect(() => {
    const timer = setTimeout(next, WAIT);
    return () => clearTimeout(timer);
  }, []);
  return (
    <Walk
      street={<Passing shops={shops} />}
      onSkip={next}
    />
  );
}

/** The same for a sample shelf. */
export function ShelfWalk() {
  const [line] = useState(() => visitNow(getState())?.line ?? '');
  const [shops] = useState(() => STREET.filter(id => id !== shopOf(line) && !getState().off.includes(id)).slice(0, 2));
  const arrive = () => isAt('shelf-loading') && go('shelf-answer', { replace: true, change: () => {
    const { result, name } = sampleResult(line, getState());
    shelf.result = result;
    update(state => visitShop(earnShelf(state, result.coins, name), line));
  } });
  useEffect(() => {
    forgetShelf();
    const timer = setTimeout(arrive, WAIT);
    return () => clearTimeout(timer);
  }, []);
  return <Walk shelf street={<Passing shops={shops} />} onSkip={arrive} />;
}

/** A tester's photo: the walk goes on until the answer is there, but never less than for the samples. */
export function Reading() {
  const [shops] = useState(() => STREET.filter(id => !getState().off.includes(id) && (photo.shelf === undefined || id !== shopOf(photo.shelf))));
  const [ofShelf] = useState(() => photo.shelf !== undefined);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const started = useRef(performance.now());
  useEffect(() => {
    const left = new AbortController();
    // Let a cancelled mount (including development StrictMode) leave before starting the upload.
    queueMicrotask(() => {
      if (left.signal.aborted || !isAt(ofShelf ? 'shelf-loading' : 'loading')) return;
      readPhoto({ taken: photo.taken!, shelf: photo.shelf }, left.signal).then(outcome => left.signal.aborted || setOutcome(outcome));
    });
    return () => left.abort();
  }, []);
  useEffect(() => {
    if (!outcome) return;
    const timer = setTimeout(() => arrive(outcome), WAIT - (performance.now() - started.current));
    return () => clearTimeout(timer);
  }, [outcome]);
  const wide = 390 * shops.length;
  return (
    <Walk
      shelf={ofShelf}
      street={shops.length > 0 && (
        // Three times the same shops, so that the street has no end on either side
        <svg className="street endless" aria-hidden="true" viewBox={`0 0 ${wide * 3} 320`} fill="none" style={{ '--shops': shops.length } as CSSProperties}>
          {[0, 1, 2].map(round => shops.map((id, i) => <ShopFront key={`${id} ${round}`} id={id} x={57 + 390 * i + wide * round} />))}
        </svg>
      )}
      onSkip={outcome && (() => arrive(outcome))}
    />
  );
}

/** What walks: a receipt, or the price label of a shelf. */
const PAPER = { receipt: ['M56 14H144Q152 14 152 22V184L141 174L130 184L119 174L108 184L97 174L86 184L75 174L64 184L48 174V22Q48 14 56 14Z', 'M66 36H112M124 36H134M66 52H100M124 52H134'], shelf: ['M52 30H148Q160 30 160 42V160Q160 172 148 172H52Q40 172 40 160V42Q40 30 52 30Z', 'M84 152H112M128 152H144'] };

function Walk({ street, onSkip, shelf = false }: { shelf?: boolean; street: ReactNode; onSkip: (() => void) | null }) {
  const [paper, lines] = PAPER[shelf ? 'shelf' : 'receipt'];
  return (
    <Screen name="loading" label="Checking the shops">
      <div className="sky"><h1>Checking<br />the shops...</h1></div>
      {street}
      <svg className="runner" role="img" aria-label={`${shelf ? 'A price label' : 'Your receipt'} running past the shops`} viewBox="0 0 200 250" fill="none">
        <ellipse cx="100" cy="238" rx="56" ry="7" fill="#4A1030" opacity=".16" />
        <g className="bob">
          <Leg x={84} swing="swing-a" />
          <Leg x={116} swing="swing-b" />
          <Arm x={shelf ? 157 : 142} swing="swing-b" />
          <g transform="rotate(5 100 100)">
            <path d={paper} fill="#FFFFFF" />
            {shelf && <path d="M40 58V42Q40 30 52 30H148Q160 30 160 42V58Z" fill="#FFD34E" />}
            <path d={lines} stroke="#F3B7C9" strokeWidth="6" strokeLinecap="round" />
            <ellipse cx="82" cy="92" rx="8" ry="11" fill="#4A1030" />
            <ellipse cx="122" cy="92" rx="8" ry="11" fill="#4A1030" />
            <circle cx="84.5" cy="88" r="3.2" fill="#FFFFFF" />
            <circle cx="124.5" cy="88" r="3.2" fill="#FFFFFF" />
            <path d="M91 112Q102 116 113 112Q112 128 102 128Q92 128 91 112Z" fill="#4A1030" />
          </g>
          <Arm x={shelf ? 44 : 58} swing="swing-a" />
        </g>
      </svg>
      {onSkip && <button type="button" className="cover" aria-label="Skip to the result" onClick={onSkip} />}
    </Screen>
  );
}
