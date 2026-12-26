import { go } from '../router';
import { tripResult, useApp } from '../store';
import { ResultList } from './ResultList';
import { BackArrow, MainButton, Screen } from './Screen';

export function Items() {
  return (
    <Screen name="items floor" label="What's cheaper">
      <BackArrow home="savings" />
      <ResultList result={tripResult(useApp())} />
      <MainButton onClick={() => go('')}>Done</MainButton>
    </Screen>
  );
}
