import { useEffect, useState } from 'react';
import { shop, type ShopId } from '../data';
import { go } from '../router';
import type { Result } from '../savings';
import { askOnce, earn, earned, getState, seen, shouldAsk, tripReceipt, tripResult, update, useApp } from '../store';
import { EarnedTag } from './CoinTag';
import { HappyReceipt } from './HappyReceipt';
import { ResultList } from './ResultList';
import { MainButton, Screen } from './Screen';

/** The shop has a line of its own, so that long names fit. */
const BestPick = ({ id }: { id: ShopId }) => <h1 className={shop(id).name.length > 15 ? 'praise long-name' : 'praise'}>{shop(id).name}<br />was your best pick</h1>;

/** Nothing is known about other shops, so nothing is said about this one either. */
const NoPrices = ({ adds = 0 }: { adds?: number }) => (
  <>
    <h1 className="praise">No other<br />prices yet</h1>
    <p className="adds">{adds > 0 && `Your receipt adds ${adds} new ${adds === 1 ? 'one' : 'ones'}`}</p>
  </>
);

/** From another country. */
const Abroad = () => <h1 className="praise">I only know<br />Singapore prices</h1>;

/** What is said above the happy receipt, when nothing was cheaper. */
export const Praise = ({ result, id, adds }: { result: Result; id: ShopId; adds?: number }) =>
  result.foreign !== undefined ? <Abroad /> : result.unknown ? <NoPrices adds={adds} /> : <BestPick id={id} />;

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
  if (!result.items.length) {
    return (
      <Screen name="best-pick floor" label={result.foreign !== undefined ? 'I only know Singapore prices' : result.unknown ? 'No other prices yet' : 'Your best pick'}>
        <Praise result={result} id={tripReceipt(state).shop} adds={coins === undefined ? 0 : tripReceipt(state).real?.newPrices} />
        <HappyReceipt result={result} />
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
