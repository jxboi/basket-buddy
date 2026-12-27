import { useEffect, useState } from 'react';
import { ProudReceipt } from '../art/Receipts';
import { shop, type ShopId } from '../data';
import { go } from '../router';
import { savingOf } from '../savings';
import { askOnce, earn, earned, getState, seen, shouldAsk, tripReceipt, tripResult, update, useApp } from '../store';
import { EarnedTag } from './CoinTag';
import { ResultList } from './ResultList';
import { MainButton, Screen } from './Screen';

/** The shop has a line of its own, so that long names fit. */
export const BestPick = ({ id }: { id: ShopId }) => <h1 className="praise">{shop(id).name}<br />was your best pick</h1>;

/** Back to the opening screen. Someone new is offered to keep the receipts first, once. */
function leave() {
  if (!shouldAsk(getState())) return go('');
  update(askOnce);
  go('sign-in');
}

/** The answer to a photo: what costs less elsewhere, or that nothing does. */
export function Items() {
  const state = useApp();
  // The list comes out of its slot once for each photo, not after a reload or on the way back
  const [printing] = useState(() => !getState().trip?.seen);
  useEffect(() => update(s => seen(earn(s))), []);
  const result = tripResult(state);
  const coins = earned(state);
  const done = <MainButton onClick={leave}>Done</MainButton>;
  if (!savingOf(result)) {
    return (
      <Screen name="best-pick floor" label="Your best pick">
        <BestPick id={tripReceipt(state).shop} />
        <ProudReceipt paid={result.paid} />
        {done}
      </Screen>
    );
  }
  return (
    <Screen name="items floor" label="What's cheaper">
      {coins !== undefined && <EarnedTag coins={coins} />}
      <ResultList result={result} printing={printing} />
      {done}
    </Screen>
  );
}
