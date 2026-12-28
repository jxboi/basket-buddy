import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react';
import { calm } from '../motion';
import { MainButton } from './Screen';

/** As long as it takes to slide away. */
const AWAY = 300;

interface Leaving {
  leaving: boolean;
  /** It is gone. */
  onLeft(): void;
}

/** Slides up over the camera. While it leaves it still catches taps, so that the second half of a double tap takes no photo. */
export function CameraSheet({ name, modal, leaving, onLeft, children }: Leaving & { name: string; modal?: boolean; children: ReactNode }) {
  const sheet = useRef<HTMLDivElement>(null);
  useEffect(() => sheet.current!.focus({ preventScroll: true }), []);
  const left = useRef(onLeft);
  left.current = onLeft;
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => left.current(), calm() ? 0 : AWAY);
    return () => clearTimeout(timer);
  }, [leaving]);
  return (
    <>
      <div className={leaving ? 'cover dim leaving' : 'cover dim'} />
      <div ref={sheet} className={`from-below ${name}${leaving ? ' leaving' : ''}`} role="dialog" aria-modal={modal} aria-labelledby={name} aria-describedby={modal ? `${name}-more` : undefined} tabIndex={-1}>
        {children}
      </div>
    </>
  );
}

/** The buttons come up where the round one was, so the second half of a double tap could answer. */
const NOT_YET = 500;

/** The end of the receipt is not on the photo, and the shopper decides. */
export function CutOff({ album = false, onYes, onNo, ...rest }: Leaving & { /** There is no camera to snap it with. */ album?: boolean; onYes(): void; onNo(): void }) {
  const cameAt = useRef(0);
  useEffect(() => void (cameAt.current = performance.now()), []);
  const answer = (say: () => void) => (e: MouseEvent) => {
    if (rest.leaving || (e.detail && performance.now() - cameAt.current < NOT_YET)) return;
    say();
  };
  return (
    <CameraSheet name="cut-off" modal {...rest}>
      <h2 id="cut-off">Your receipt is cut off</h2>
      <p id="cut-off-more">Do you still want to use it?</p>
      <MainButton onClick={answer(onYes)}>Yes, use it</MainButton>
      <button type="button" className="no" onClick={answer(onNo)}>{album ? 'No, pick another' : 'No, snap it again'}</button>
    </CameraSheet>
  );
}
