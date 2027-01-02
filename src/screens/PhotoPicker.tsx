import { createContext, useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { AlbumIcon } from '../art/Icons';
import { forgetPhoto, photo, shrinkFile } from '../reading';
import { go, isAt, returnTo, type Route } from '../router';
import { forgetShelf } from '../shelf';
import { getState, update } from '../store';

const android = /Android/i.test(navigator.userAgent);
export const PickPhoto = createContext(() => go('camera', { replace: isAt('profile/menu') }));

type From = 'camera' | 'album';
/** The same for a shelf. In front of one the camera opens at once. */
export const PickShelf = createContext((_from: From) => go('shelf-camera', isAt('shelf-answer') ? { replace: true, change: forgetShelf } : {}));

/** Keep both inputs mounted. Safari needs the picker in the tap itself, even when
 * it closes the choices sheet. */
export function PhotoPicker({ route, children }: { route: Route; children: ReactNode }) {
  const album = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const [sheet, setSheet] = useState<'promise' | 'choices'>();
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const last = useRef(-Infinity);
  const from = useRef<Route>('');
  /** Where a photo of a shelf comes from. Not there for a receipt. */
  const shelf = useRef<From>(undefined);
  const show = (kind: 'promise' | 'choices') => {
    if (!sheet) history.pushState({ ...history.state, photoChoices: true }, '');
    setSheet(kind);
  };
  const dismiss = () => {
    setSheet(undefined);
    if (history.state?.photoChoices) history.back();
  };

  // Native modal focus and screen reader isolation, within the phone frame.
  useLayoutEffect(() => {
    if (!sheet) return;
    const box = dialog.current!;
    const phone = box.parentElement!;
    const fit = () => {
      const { left, top } = phone.getBoundingClientRect();
      box.style.left = left + phone.clientLeft + 'px';
      box.style.top = top + phone.clientTop + 'px';
    };
    fit();
    box.showModal();
    window.addEventListener('resize', fit);
    window.addEventListener('scroll', fit);
    return () => {
      box.close();
      window.removeEventListener('resize', fit);
      window.removeEventListener('scroll', fit);
    };
  }, [sheet]);

  useEffect(() => {
    const close = () => setSheet(undefined);
    window.addEventListener('popstate', close);
    return () => window.removeEventListener('popstate', close);
  }, []);

  // Even leaving and returning to the same screen must drop a pending file.
  const pending = useRef<File | null>(null);
  useLayoutEffect(() => {
    const drop = () => {
      pending.current = null;
      setBusy(false);
    };
    if (from.current !== route) drop();
    window.addEventListener('pagehide', drop);
    return () => {
      window.removeEventListener('pagehide', drop);
    };
  }, [route]);

  const open = (input: HTMLInputElement) => {
    if (sheet) {
      dialog.current!.close();
      dismiss();
    }
    last.current = performance.now();
    input.click();
  };
  const choose = () => shelf.current ? open((shelf.current === 'camera' ? camera : album).current!) : android ? show('choices') : open(album.current!);
  const pick = (ofShelf?: From) => {
    if (busy || sheet || performance.now() - last.current < 400) return;
    from.current = isAt('') ? '' : route;
    shelf.current = ofShelf;
    if (getState().told) choose();
    else show('promise');
  };

  // Somebody closed the camera without a photo of the shelf. Older phones do not say so, and then the screen stays.
  useEffect(() => {
    const input = camera.current!;
    const closed = () => {
      if (!shelf.current || !isAt(from.current)) return;
      if (from.current === '') go('shelf');
      else if (from.current !== 'shelf') returnTo('shelf', from.current === 'trouble' ? forgetPhoto : forgetShelf);
    };
    input.addEventListener('cancel', closed);
    return () => input.removeEventListener('cancel', closed);
  }, []);

  const send = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || pending.current || !isAt(from.current)) return;
    setBusy(true);
    pending.current = file;
    const taken = await shrinkFile(file).catch(() => null);
    if (pending.current !== file) return;
    pending.current = null;
    setBusy(false);
    if (!isAt(from.current)) return;
    forgetPhoto();
    if (taken) photo.taken = taken;
    else photo.trouble = 'unopened';
    const ofShelf = shelf.current !== undefined;
    if (ofShelf) photo.ofShelf = true;
    go(!taken ? 'trouble' : ofShelf ? 'shelf-loading' : 'loading', {
      replace: ['trouble', 'profile/menu', 'shelf-answer'].includes(from.current),
      ...(ofShelf && { change: forgetShelf }),
    });
  };

  return (
    <PickPhoto.Provider value={() => pick()}>
      <PickShelf.Provider value={pick}>{children}</PickShelf.Provider>
      <input hidden ref={album} type="file" accept="image/jpeg,image/png,image/webp" onChange={send} />
      <input hidden ref={camera} type="file" accept="image/*" capture="environment" onChange={send} />
      <dialog
        ref={dialog} className={`photo-dialog ${sheet ?? ''}`} aria-labelledby={sheet === 'promise' ? 'promise' : undefined}
        aria-label={sheet === 'choices' ? 'Your receipt' : undefined}
        onKeyDown={e => e.stopPropagation()} onCancel={e => { e.preventDefault(); dismiss(); }}
        onClick={e => { if (e.target === e.currentTarget) dismiss(); }}>
        {sheet && (sheet === 'promise' ? (
          <div className="from-below">
            <p id="promise"><span>Your photo is read by AI,</span> <span>and we don't keep it.</span> {getState().signedIn && shelf.current === undefined ? <><span>Your account keeps</span> <span>what is on the receipt.</span></> : <><span>We only keep the prices</span> <span>and the shop.</span></>}</p>
            <button type="button" className="main-button" onClick={() => {
              update(s => ({ ...s, told: true }));
              choose();
            }}>OK</button>
          </div>
        ) : (
          <div className="glass menu photo-menu">
            <button type="button" onClick={() => open(camera.current!)}>
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round">
                <path d="M4 8h3.5L9 5h6l1.5 3H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />
                <circle cx="12" cy="13" r="3.5" />
              </svg>
              Take a photo
            </button>
            <button type="button" onClick={() => open(album.current!)}><AlbumIcon />Pick from my photos</button>
          </div>
        ))}
      </dialog>
    </PickPhoto.Provider>
  );
}
