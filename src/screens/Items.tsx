import { useEffect, useState } from 'react';
import { ProudReceipt } from '../art/Receipts';
import { shop, type ShopId } from '../data';
import { go } from '../router';
import { savingOf } from '../savings';
import { earn, getState, seen, totalCoins, tripReceipt, tripResult, update, useApp, willEarn } from '../store';
import { CoinTag } from './CoinTag';
import { ResultList } from './ResultList';
import { MainButton, Screen } from './Screen';

/** The savings come first. The coins roll this long after, when the list stands still. */
const LIST = 1500;
const BEST_PICK = 900;

/** The shop has a line of its own, so that long names fit. */
export const BestPick = ({ id }: { id: ShopId }) => <h1 className="praise">{shop(id).name}<br />was your best pick</h1>;

/** The answer to a photo: what costs less elsewhere, or that nothing does. */
export function Items() {
  const state = useApp();
  // The coins are added while the answer is already there, and roll only then
  const [before] = useState(() => (willEarn(getState()) ? totalCoins(getState()) : undefined));
  // The list comes out of its slot once for each photo, not after a reload or on the way back
  const [printing] = useState(() => !getState().trip?.seen);
  useEffect(() => update(s => seen(earn(s))), []);
  const total = totalCoins(earn(state));
  const result = tripResult(state);
  const done = <MainButton onClick={() => go('')}>Done</MainButton>;
  if (!savingOf(result)) {
    return (
      <Screen name="best-pick floor" label="Your best pick">
        <CoinTag coins={total} from={before} wait={BEST_PICK} />
        <BestPick id={tripReceipt(state).shop} />
        <ProudReceipt paid={result.paid} />
        {done}
      </Screen>
    );
  }
  return (
    <Screen name="items floor" label="What's cheaper">
      <CoinTag coins={total} from={before} wait={LIST} />
      <div className={printing ? 'slot printing' : 'slot'}>
        <ResultList result={result} />
      </div>
      {done}
    </Screen>
  );
}
