import { JarIcon } from '../art/Icons';
import { go } from '../router';

/** The number of coins, which opens the coin jar. */
export const CoinTag = ({ coins }: { coins: number }) => (
  <button type="button" className="coin-tag" aria-label={`${coins} coins. Open the coin jar`} onClick={() => go('jar')}>
    <JarIcon empty={!coins} />
    {coins}
  </button>
);

/** The same with what one receipt or shelf earned. */
export const EarnedTag = ({ coins, from = 'receipt' }: { coins: number; from?: 'receipt' | 'shelf' }) => (
  <button type="button" className="coin-tag" aria-label={`${coins} coins for this ${from}. Open the coin jar`} onClick={() => go('jar')}>
    <JarIcon empty={false} />
    +{coins}
  </button>
);
