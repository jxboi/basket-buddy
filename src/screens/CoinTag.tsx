import { JarIcon } from '../art/Icons';
import { go } from '../router';

/** The number of coins, which opens the coin jar. */
export const CoinTag = ({ coins }: { coins: number }) => (
  <button type="button" className="coin-tag" aria-label={`${coins} coins. Open the coin jar`} onClick={() => go('jar')}>
    <JarIcon empty={!coins} />
    {coins}
  </button>
);

/** The same with what one receipt earned. */
export const EarnedTag = ({ coins }: { coins: number }) => (
  <button type="button" className="coin-tag" aria-label={`${coins} coins for this receipt. Open the coin jar`} onClick={() => go('jar')}>
    <JarIcon empty={false} />
    +{coins}
  </button>
);
