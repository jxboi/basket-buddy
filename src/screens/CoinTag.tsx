import { CoinIcon, JarIcon } from '../art/Icons';
import { go } from '../router';

/** The number of coins, which opens the coin jar. */
export const CoinTag = ({ coins }: { coins: number }) => (
  <button type="button" className="coin-tag" aria-label={`${coins} coins. Open the coin jar`} onClick={() => go('jar')}>
    <JarIcon empty={!coins} />
    {coins}
  </button>
);

/** What one receipt earned. It opens the coin jar too. */
export const EarnedTag = ({ coins }: { coins: number }) => (
  <button type="button" className="coin-tag earned" aria-label={`${coins} coins for this receipt. Open the coin jar`} onClick={() => go('jar')}>
    +{coins}
    <CoinIcon />
  </button>
);
