import { createContext, useEffect, useRef, type ChangeEvent, type ReactNode } from 'react';
import { AlbumIcon } from '../art/Icons';
import { forgetPhoto, photo, shrinkFile } from '../reading';
import { go, isAt, type Route } from '../router';

const android = /Android/i.test(navigator.userAgent);
export const PickPhoto = createContext<() => void>(() => {});

/** The inputs stay mounted while a declined photo gives way to the opening screen.
 * Safari needs the picker to open in the tap itself, before the screen changes. */
export function PhotoPicker({ route, children }: { route: Route; children: ReactNode }) {
  const album = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const menu = useRef<HTMLDialogElement>(null);
  const busy = useRef(false);
  const pick = () => {
    if (busy.current) return;
    if (!android) return album.current!.click();
    const dialog = menu.current!;
    if (dialog.open) return;
    // Back belongs to the menu. Keep the underlying screen in the previous step.
    history.pushState({ ...history.state, photoChoices: true }, '');
    dialog.showModal();
  };
  useEffect(() => {
    if (!android) return;
    const dismiss = () => menu.current?.close();
    window.addEventListener('popstate', dismiss);
    return () => window.removeEventListener('popstate', dismiss);
  }, []);
  useEffect(() => {
    if (route !== '') menu.current?.close();
  }, [route]);

  const send = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || busy.current) return;
    const from = isAt('') ? '' : route;
    busy.current = true;
    const taken = await shrinkFile(file).catch(() => null);
    busy.current = false;
    if (!isAt(from)) return;
    forgetPhoto();
    if (taken) {
      photo.taken = taken;
      go('loading');
    } else {
      photo.trouble = 'unopened';
      go('trouble');
    }
  };

  return (
    <PickPhoto.Provider value={pick}>
      {children}
      <input hidden ref={album} type="file" accept="image/jpeg,image/png,image/webp" onChange={send} />
      {android && <>
        <input hidden ref={camera} type="file" accept="image/*" capture="environment" onChange={send} />
        <dialog ref={menu} className="glass menu photo-menu" aria-label="Your receipt" onClose={() => {
          // Escape, a tap outside or a choice also removes the menu's step.
          if (history.state?.photoChoices) history.back();
        }} onClick={e => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}>
          <button type="button" onClick={() => { menu.current!.close(); camera.current!.click(); }}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round">
              <path d="M4 8h3.5L9 5h6l1.5 3H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />
              <circle cx="12" cy="13" r="3.5" />
            </svg>
            Take a photo
          </button>
          <button type="button" onClick={() => { menu.current!.close(); album.current!.click(); }}><AlbumIcon />Pick from my photos</button>
        </dialog>
      </>}
    </PickPhoto.Provider>
  );
}
