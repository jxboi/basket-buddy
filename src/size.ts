import { useLayoutEffect, useRef, useState } from 'react';
import type { Size } from './map';

/** Size of an element in design pixels, and how big one of those is on this phone. Null until it is measured, before anything is painted. */
export function useSize<T extends HTMLElement>() {
  const box = useRef<T>(null);
  const [size, setSize] = useState<(Size & { unit: number }) | null>(null);
  useLayoutEffect(() => {
    const el = box.current!;
    const measure = () => {
      const unit = parseFloat(getComputedStyle(el).getPropertyValue('--u')) || 1;
      setSize({ w: el.clientWidth / unit, h: el.clientHeight / unit, unit });
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return [box, size] as const;
}
