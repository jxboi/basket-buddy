import { ProudReceipt } from '../art/Receipts';
import { shop } from '../data';
import { savingOf } from '../savings';
import { shortDate, type Earned } from '../store';
import { ResultList } from './ResultList';
import { BestPick, NoPrices } from './Items';
import { BackArrow, Screen } from './Screen';

/** An earlier receipt with the result of its day, on top of the coin jar. */
export function OpenedReceipt({ receipt }: { receipt: Earned }) {
  const { result } = receipt;
  const from = shop(receipt.shop).name;
  const title = `${from}, ${shortDate(receipt.date)}`;
  // Longer than any shop with a drawing makes it
  const css = title.length > 21 ? 'title long-name' : 'title';
  const label = `${from} receipt, ${shortDate(receipt.date)}`;
  if (!savingOf(result)) {
    return (
      <Screen name="opened best-pick floor" label={label}>
        <BackArrow home="jar" />
        <p className={css}>{title}</p>
        {result.unknown ? <NoPrices /> : <BestPick id={receipt.shop} />}
        <ProudReceipt paid={result.paid} />
      </Screen>
    );
  }
  return (
    <Screen name="opened floor" label={label}>
      <BackArrow home="jar" />
      <h1 className={css}>{title}</h1>
      <svg className="rope" aria-hidden="true" viewBox="0 0 390 40" preserveAspectRatio="none" fill="none">
        <path d="M-4 6Q195 28 394 6" stroke="#4A1030" strokeWidth="3" />
      </svg>
      <ResultList result={result} pegged />
    </Screen>
  );
}
