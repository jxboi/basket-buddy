import { useContext, useEffect, useState } from 'react';
import { getAccount } from '../account';
import { go } from '../router';
import { askOnce, earn, earned, getState, seen, shouldAsk, tripReceipt, tripResult, update, useApp } from '../store';
import { TESTER } from '../tester';
import { EarnedTag } from './CoinTag';
import { PickPhoto } from './PhotoPicker';
import { ResultList } from './ResultList';
import { MainButton, Screen } from './Screen';

/** Back to the opening screen. Someone new is offered to keep the receipts first, once. */
function leave() {
  if (!shouldAsk(getState()) || (TESTER && !getAccount().open)) return go('');
  update(askOnce);
  go('sign-in');
}

/** The answer to a photo: what costs less elsewhere, or that nothing does. */
export function Items() {
  const state = useApp();
  const pickAnother = useContext(PickPhoto);
  // The list comes out of its slot once for each photo, not after a reload or on the way back
  const [printing] = useState(() => !getState().trip?.seen);
  useEffect(() => update(s => seen(earn(s))), []);
  const result = tripResult(state);
  const coins = earned(state);
  const done = <MainButton onClick={leave}>Done</MainButton>;
  return (
    <Screen name="items floor" label={result.items.length ? "What's cheaper" : 'What you bought'}>
      {coins !== undefined && <EarnedTag coins={coins} />}
      <ResultList from={tripReceipt(state).shop} result={result} printing={printing} again={coins === undefined} retry={result.cut ? pickAnother : undefined} />
      {done}
    </Screen>
  );
}
