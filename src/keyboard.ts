import { useEffect, useState, type RefObject } from 'react';

/** Less room than this above the keyboard, in pixels, and a sheet leaves out some of its air. */
const TIGHT = 300;
/** The keyboard starts to go as soon as a button is touched. The sheet waits, so that the tap still lands on that button. */
const SETTLE = 180;

/**
 * How much of the bottom of the phone is behind the keyboard, in pixels, while `field` is on the page.
 * The keyboard of a phone lies over the page and changes only the visual viewport.
 */
export function useKeyboard(field: RefObject<HTMLElement | null>) {
  const [room, setRoom] = useState({ lift: 0, tight: false });
  useEffect(() => {
    const el = field.current!;
    const view = window.visualViewport;
    let timer = 0;
    const measure = () => {
      const phone = el.closest('.phone')?.getBoundingClientRect();
      // Zoomed in by hand, the visual viewport says nothing about a keyboard
      if (!phone || !view || view.scale > 1.05) return;
      const lift = Math.max(0, Math.round(phone.bottom - view.offsetTop - view.height));
      const tight = lift > 0 && view.height < TIGHT;
      setRoom(was => (was.lift === lift && was.tight === tight ? was : { lift, tight }));
    };
    const later = () => {
      clearTimeout(timer);
      timer = window.setTimeout(measure, SETTLE);
    };
    // Growing room waits too, because then the keyboard is on its way out
    let height = view?.height ?? 0;
    const change = () => {
      const now = view?.height ?? 0;
      if (now > height) later();
      else {
        clearTimeout(timer);
        measure();
      }
      height = now;
    };
    measure();
    view?.addEventListener('resize', change);
    view?.addEventListener('scroll', change);
    window.addEventListener('scroll', change);
    return () => {
      clearTimeout(timer);
      view?.removeEventListener('resize', change);
      view?.removeEventListener('scroll', change);
      window.removeEventListener('scroll', change);
    };
  }, []);
  return room;
}
