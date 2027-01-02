import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { TypedFront } from '../art/Shops';
import { shop } from '../data';
import { forgetPhoto, nameShop, photo, readShelf, type Failed, type ShelfRead } from '../reading';
import { go, isAt, returnTo } from '../router';
import { forgetShelf, sampleResult, shelf, shelfResult, shopOf, whereOf, type ShelfResult } from '../shelf';
import { LONGEST_LINE } from '../shopLine';
import { allShops, earnShelf, getState, update, visitNow, visitShop, type State } from '../store';
import { nextLine, spellOut, suggest, withoutAt, withoutNeedlessPlace } from '../suggest';
import { knownShops, TESTER } from '../tester';
import { Endless, Runner, STREET } from './Loading';
import { MainButton, Screen } from './Screen';
import { Close } from './Shelf';

// While the photo of a shelf is read, somebody says in which shop it is

/** The walk takes at least so long. */
const WALK = 2000;
/** With the answer already waiting for the shop: the street opens up first. */
const OPENS = 900;

const sameLine = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
/** The lines from before, the last one first, then those of other testers, and then the shops without a place. */
const linesOf = (state: State, others: string[]) =>
  [...(state.visit?.lines ?? []), ...others, ...allShops(state).map(({ id }) => shop(id).name)].map(withoutNeedlessPlace).filter((line, i, all) => all.findIndex(other => sameLine(line, other)) === i);

/** What came back, for the shop of this line. */
type Came = Failed | { result: ShelfResult; line: string; name?: string };

/** `typed` is what somebody was still typing. */
function arrive(came: Came, typed: string | undefined) {
  if (!isAt('shelf-loading')) return;
  if ('result' in came) {
    const { result, line, name } = came;
    return go('shelf-answer', { replace: true, change: () => {
      forgetPhoto();
      forgetShelf();
      shelf.result = result;
      update(state => visitShop(earnShelf(state, result.coins, name), line));
    } });
  }
  if ('invite' in came) return go('invite', { replace: true });
  photo.trouble = came.trouble;
  shelf.typed = typed;
  go('trouble', { replace: true });
}

export function ShelfWait() {
  const [last] = useState(() => withoutNeedlessPlace(getState().visit?.line ?? ''));
  const [draft] = useState(() => shelf.typed);
  /** The shop, once it is settled for this photo. */
  const [line, setLine] = useState(() => (draft === undefined && visitNow(getState()) ? last : null));
  const [asks, setAsks] = useState<'confirm' | 'type'>(draft === undefined && last ? 'confirm' : 'type');
  const mode = line === null ? asks : 'walk';
  const [shops] = useState(() => STREET.filter(id => !getState().off.includes(id) && id !== shopOf(last)));
  const typed = useRef<string>(undefined);
  const started = useRef(performance.now());
  const settled = useRef(-Infinity);
  const scene = useRef<HTMLDivElement>(null);

  const [read, setRead] = useState<ShelfRead | 'sample' | null>(null);
  const [failed, setFailed] = useState<Failed | null>(null);
  const [answer, setAnswer] = useState<Came | null>(null);
  useEffect(() => {
    delete shelf.typed;
    if (!TESTER) return setRead('sample');
    const left = new AbortController();
    // Let a cancelled mount (including development StrictMode) leave before starting the upload.
    queueMicrotask(() => {
      if (left.signal.aborted || !isAt('shelf-loading')) return;
      readShelf(photo.taken!, left.signal).then(said => {
        if (left.signal.aborted) return;
        if ('waiting' in said) setRead(said);
        else setFailed(said);
      });
    });
    return () => left.abort();
  }, []);
  /** How long the walk still has to go, in milliseconds. */
  const toGo = () => Math.max(started.current + WALK, settled.current + OPENS) - performance.now();
  // Another shop takes the place of the one before. The server saves the prices right before it answers, so it
  // gets the shop only when the answer can show at once. Until then "Change" is in time.
  useEffect(() => {
    setAnswer(null);
    if (!read || line === null) return;
    if (read === 'sample') return setAnswer({ ...sampleResult(line, getState(), shelf.sample), line });
    const left = new AbortController();
    const timer = setTimeout(() => {
      nameShop(read, line, left.signal).then(said => left.signal.aborted || setAnswer('shelf' in said ? { result: shelfResult(said.shelf, getState().off), line } : said));
    }, toGo());
    return () => {
      clearTimeout(timer);
      left.abort();
    };
  }, [read, line]);
  // A photo that brings nothing says so at once, also while somebody types
  const came = failed ?? (line === null ? null : answer);
  useEffect(() => {
    if (!came) return;
    const timer = setTimeout(() => arrive(came, typed.current), 'result' in came ? toGo() : started.current + WALK - performance.now());
    return () => clearTimeout(timer);
  }, [came]);

  // What had the focus is gone with its question
  useEffect(() => {
    if (mode !== 'type' && (!document.activeElement || document.activeElement === document.body)) scene.current!.closest('main')!.focus({ preventScroll: true });
  }, [mode]);

  const settle = (line: string) => {
    settled.current = performance.now();
    typed.current = undefined;
    update(state => visitShop(state, line));
    setLine(line);
  };
  // An iPhone brings the keyboard only in the same moment as the tap
  const change = () => flushSync(() => {
    setAsks('type');
    setLine(null);
  });
  const leave = <Close onClick={() => returnTo('', forgetPhoto)} />;
  return (
    <Screen name={`wait m-${mode}`} label="Checking the shops">
      <div ref={scene} className="scene">
        <div className="sky"><h1>Checking<br />the shops...</h1></div>
        <Endless shops={shops} />
        <Runner shelf />
        {mode === 'confirm' && leave}
      </div>
      {line !== null && (
        <>
          {came && <button type="button" className="cover" aria-label="Skip to the result" onClick={() => arrive(came, undefined)} />}
          <button type="button" className="shop-line" aria-label={`${line}. Change the shop`} onClick={change}>{line} <u>Change</u></button>
        </>
      )}
      {mode === 'confirm' && (
        <div className="ask confirm">
          <h2 className={last.length > 34 ? 'long' : undefined}>Still at {last.replace(/ at /i, ', ')}?</h2>
          <MainButton onClick={() => settle(last)}>Yes</MainButton>
          <button type="button" className="or-shelf" onClick={change}><u>Change</u></button>
        </div>
      )}
      {mode === 'type' && <WhichShop before={getState().visit ? withoutNeedlessPlace(getState().visit!.line) : ''} draft={draft} onType={text => void (typed.current = text)} onDone={settle}>{leave}</WhichShop>}
    </Screen>
  );
}

function WhichShop({ before, draft, onType, onDone, children }: { children: ReactNode; before: string; draft?: string; onType(text: string | undefined): void; onDone(line: string): void }) {
  const [text, setText] = useState(draft ?? before);
  const [others, setOthers] = useState<string[]>([]);
  const field = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const filled = useRef(-Infinity);
  const lines = linesOf(getState(), others);
  const [rubbing, setRubbing] = useState(false);
  // The shop from before is complete, and nothing drops down until somebody types
  const untouched = text === before;
  const { options, rest, full } = untouched ? { options: [], rest: '', full: '' } : suggest(text, lines, rubbing);
  const ready = /[\p{L}\p{N}]/u.test(text);
  useLayoutEffect(() => {
    field.current!.focus({ preventScroll: true });
    if (draft === undefined) field.current!.select();
  }, []);
  useEffect(() => {
    if (!TESTER) return;
    const left = new AbortController();
    knownShops(left.signal).then(shops => left.signal.aborted || setOthers(shops));
    return () => left.abort();
  }, []);
  useLayoutEffect(() => {
    onType(untouched ? undefined : text);
    if (box.current) box.current.scrollTop = 0;
    // A long line scrolls inside its field, and the grey letters can't follow
    const el = field.current!;
    if (ghost.current) ghost.current.style.visibility = el.scrollWidth > el.clientWidth ? 'hidden' : '';
  }, [text]);
  /** A shop still needs its place, so the line goes on. With its place, or without the need for one, it is done. */
  const take = (taken: string, done = !/\sat\s$/i.test(taken)) => {
    // The list closes and "Next" moves up, so the second half of a double tap would press that
    if (performance.now() - filled.current < 300) return;
    const line = withoutNeedlessPlace(taken);
    if (done || line !== taken) return onDone(lines.find(known => sameLine(known, line)) ?? line);
    filled.current = performance.now();
    setRubbing(false);
    setText(line.slice(0, LONGEST_LINE));
    field.current!.focus({ preventScroll: true });
  };
  const next = () => {
    if (!ready) return field.current!.focus({ preventScroll: true });
    if (untouched) return take(text, true);
    const { line, done } = nextLine(text, lines, full);
    take(line, done);
  };
  return (
    // A tap on a suggestion or beside the field leaves the keyboard up
    <div className="ask which floor" onMouseDown={e => (e.target as Element).tagName !== 'INPUT' && e.preventDefault()}>
      {children}
      <h2>Which shop?</h2>
      <div className="form">
        <div className="typing">
          {rest && <div ref={ghost} className="ghost" aria-hidden="true"><i>{text}</i><span>{rest}</span></div>}
          <input
            ref={field} type="text" autoComplete="off" autoCorrect="off" autoCapitalize="words" spellCheck={false} enterKeyHint="next" maxLength={LONGEST_LINE}
            aria-label="Shop and place" placeholder="Popular Bookstore at Bedok Mall" value={text}
            onChange={e => {
              const line = e.target.value.slice(0, LONGEST_LINE);
              const fewer = /^delete/.test((e.nativeEvent as InputEvent).inputType ?? '');
              setRubbing(fewer);
              setText(fewer || e.target.selectionStart !== line.length ? line : spellOut(line, lines).slice(0, LONGEST_LINE));
            }}
            onKeyDown={e => {
              if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
              e.preventDefault();
              next();
            }}
          />
        </div>
        {options.length > 0 && (
          <div ref={box} className="known" role="group" aria-label="Suggestions">
            {options.map(({ text, line, bold: [from, to] }) => (
              <button key={text} type="button" onClick={() => take(line)}>{text.slice(0, from)}<b>{text.slice(from, to)}</b>{text.slice(to)}</button>
            ))}
          </div>
        )}
        <button type="button" className="main-button" aria-disabled={!ready} onClick={next}>Next</button>
      </div>
      <svg className="front" aria-hidden="true" viewBox="0 46 276 274" fill="none"><TypedFront {...whereOf(withoutAt(text))} /></svg>
      <p className="credit">Map data: Overture, © OpenStreetMap</p>
    </div>
  );
}
