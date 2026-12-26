import { useEffect, useState, type CSSProperties } from 'react';
import { JarIcon } from '../art/Icons';
import { calm } from '../motion';
import { go } from '../router';

/** The savings come first. The coins wait this long before they roll. */
const WAIT = 900;

/** The number of coins, which opens the coin jar. With `from` it rolls up from there, once. */
export function CoinTag({ coins, from = coins }: { coins: number; from?: number }) {
  const [rolled, setRolled] = useState(() => from === coins || calm());
  useEffect(() => {
    if (rolled) return;
    const timer = setTimeout(() => setRolled(true), WAIT);
    return () => clearTimeout(timer);
  }, [rolled]);
  return (
    <button type="button" className="coin-tag" aria-label={`${coins} coins. Open the coin jar`} onClick={() => go('jar')}>
      <JarIcon empty={!(rolled ? coins : from)} />
      {from === coins ? coins : <Reels from={from} to={coins} rolled={rolled} />}
    </button>
  );
}

/** One strip of digits for each place, like a counter. A digit that stays the same has no strip. */
function Reels({ from, to, rolled }: { from: number; to: number; rolled: boolean }) {
  const places = String(to).length;
  return (
    <span className="reels" aria-hidden="true">
      {Array.from({ length: places }, (_, i) => {
        const unit = 10 ** (places - 1 - i);
        const first = Math.floor(from / unit);
        const steps = Math.floor(to / unit) - first;
        if (!steps) return <span key={unit}>{first % 10}</span>;
        // A place the old number did not have starts closed, and opens as it rolls
        const closed = !first && unit > 1 && !rolled;
        return (
          <span key={unit} className={closed ? 'reel closed' : 'reel'}>
            <span style={{ '--rolled': rolled ? steps : 0 } as CSSProperties}>
              {Array.from({ length: steps + 1 }, (_, n) => <b key={n}>{first + n || unit === 1 ? (first + n) % 10 : ''}</b>)}
            </span>
          </span>
        );
      })}
    </span>
  );
}
