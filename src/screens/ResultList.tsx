import { useLayoutEffect, useRef, useState } from 'react';
import { Grocery } from '../art/Grocery';
import { nameOf, shop } from '../data';
import { amount, less, savingOf, type Result } from '../savings';
import { isNew, shortDate, useApp } from '../store';

const Change = ({ from, to }: { from: number; to: number }) => (
  <span className="change">
    {amount(from)}
    <svg role="img" aria-label="to" viewBox="0 0 16 12" fill="none" stroke="#6B3420" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 6H14M10 2L14 6L10 10" />
    </svg>
    {amount(to)}
  </span>
);

const TEETH = Array.from({ length: 21 }, (_, i) => `L${346 - i * 17.3} ${i % 2 ? 16 : 4}`).join('');

/** Whether the items need to scroll, because this phone has no room for all of them. */
function useLong(result: Result, tagged: boolean) {
  const list = useRef<HTMLDivElement>(null);
  const [long, setLong] = useState(false);
  useLayoutEffect(() => {
    const el = list.current!;
    const items = el.querySelector('ul')!;
    const measure = () => {
      // Scrolling items take all the room there is, so look at how they would stand without it
      const was = el.classList.contains('long');
      el.classList.remove('long');
      const over = items.scrollHeight > items.clientHeight + 1;
      el.classList.toggle('long', was);
      setLong(over);
    };
    measure();
    document.fonts.ready.then(measure);
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [result.items.length, tagged]);
  return [list, long] as const;
}

/** The yellow receipt with what costs less, and where. With `pegged` it hangs from a red peg. */
export function ResultList({ result, pegged = false }: { result: Result; pegged?: boolean }) {
  const state = useApp();
  const { paid, items } = result;
  const saving = savingOf(result);
  const tagged = items.some(i => isNew(state, i.shop));
  const [list, long] = useLong(result, tagged);
  return (
    <div ref={list} className={`list${long ? ' long' : ''}${tagged ? ' tagged' : ''}${pegged ? ' pegged' : ''}`}>
      <ul aria-label="Items that cost less elsewhere" tabIndex={long ? 0 : undefined}>
        {items.map(({ id, shop: at, paid, price, seen }) => (
          <li key={id}>
            <Grocery id={id} />
            <span className="what">
              <b>{nameOf(id)}</b>
              <span className="where"><span>{shop(at).name}</span> {isNew(state, at) && <span className="tag">New to you</span>}</span>
            </span>
            {/* An old price is only shown. It has no saving, so the list still adds up to the total. */}
            <span className="money">
              {!seen && <b>{less(paid - price)}</b>}
              <Change from={paid} to={price} />
              {seen && <span className="seen">seen {shortDate(seen)}</span>}
            </span>
          </li>
        ))}
      </ul>
      <div className="total">
        <b>All together</b>
        <span className="money"><b>{less(saving)}</b><Change from={paid} to={paid - saving} /></span>
      </div>
      <svg className="teeth" aria-hidden="true" viewBox="0 0 346 18" preserveAspectRatio="none"><path d={`M0 0H346${TEETH}Z`} fill="#FFD34E" /></svg>
      {pegged && <i className="peg" />}
    </div>
  );
}
