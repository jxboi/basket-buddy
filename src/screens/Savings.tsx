import { useEffect, useState } from 'react';
import { ProudReceipt, TwoReceipts } from '../art/Receipts';
import { shop, type ShopId } from '../data';
import { go } from '../router';
import { dollars, savingOf } from '../savings';
import { earn, getState, totalCoins, tripReceipt, tripResult, update, useApp, willEarn } from '../store';
import { CoinTag } from './CoinTag';
import { MainButton, Screen } from './Screen';

/** The shop has a line of its own, so that long names fit. */
export const BestPick = ({ id }: { id: ShopId }) => <h1 className="praise">{shop(id).name}<br />was your best pick</h1>;

export function Savings() {
  const state = useApp();
  // The coins are added while the savings are already there, and roll only then
  const [before] = useState(() => (willEarn(getState()) ? totalCoins(getState()) : undefined));
  useEffect(() => update(earn), []);
  const total = totalCoins(willEarn(state) ? earn(state) : state);
  const result = tripResult(state);
  const { paid } = result;
  const saving = savingOf(result);
  return (
    <Screen name="savings floor" label="Your savings">
      <CoinTag coins={total} from={before} />
      {saving ? (
        <>
          <h1>Same groceries,<br />{dollars(saving)} less</h1>
          <TwoReceipts paid={paid} couldPay={paid - saving} onOpen={() => go('items')} />
          <MainButton onClick={() => go('items')}>See what's cheaper</MainButton>
        </>
      ) : (
        <>
          <BestPick id={tripReceipt(state).shop} />
          <ProudReceipt paid={paid} />
          <MainButton onClick={() => go('')}>Done</MainButton>
        </>
      )}
    </Screen>
  );
}
