import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react';
import { back, type Route } from '../router';
import { BackIcon } from '../art/Icons';

let first = true;

/** The page of one screen. Moves focus here, so the keyboard and screen readers follow along. One that is `covered` by another keeps its place out of sight. */
export function Screen({ name, label, covered = false, children }: { name: string; label: string; covered?: boolean; children: ReactNode }) {
  const page = useRef<HTMLElement>(null);
  useEffect(() => {
    if (covered) return;
    document.title = `${label} · Basket Buddy`;
    // A dialog or the receipt row we just returned to may already have the focus.
    if (!first && !page.current?.contains(document.activeElement) && !document.activeElement?.closest('[role=dialog]')) {
      page.current?.focus({ preventScroll: true });
    }
    first = false;
  }, [label, covered]);
  return (
    <main ref={page} tabIndex={-1} className={`screen ${name}${covered ? ' covered' : ''}`} aria-label={label} inert={covered} aria-hidden={covered || undefined}>
      {children}
    </main>
  );
}

export const BackArrow = ({ home }: { home: Route }) => (
  <button type="button" className="icon-button" aria-label="Back" onClick={() => back(home)}>
    <BackIcon />
  </button>
);

export const MainButton = ({ onClick, children }: { onClick(e: MouseEvent): void; children: ReactNode }) => (
  <button type="button" className="main-button" onClick={onClick}>{children}</button>
);
