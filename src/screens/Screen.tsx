import { useEffect, useRef, type ReactNode } from 'react';
import { back, type Route } from '../router';
import { BackIcon } from '../art/Icons';

let first = true;

/** The page of one screen. Moves focus here, so the keyboard and screen readers follow along. */
export function Screen({ name, label, children }: { name: string; label: string; children: ReactNode }) {
  const page = useRef<HTMLElement>(null);
  useEffect(() => {
    document.title = `${label} · Basket Buddy`;
    if (!first) page.current?.focus({ preventScroll: true });
    first = false;
  }, [label]);
  return (
    <main ref={page} tabIndex={-1} className={`screen ${name}`} aria-label={label}>
      {children}
    </main>
  );
}

export const BackArrow = ({ home }: { home: Route }) => (
  <button type="button" className="icon-button" aria-label="Back" onClick={() => back(home)}>
    <BackIcon />
  </button>
);

export const MainButton = ({ onClick, children }: { onClick(): void; children: ReactNode }) => (
  <button type="button" className="main-button" onClick={onClick}>{children}</button>
);
