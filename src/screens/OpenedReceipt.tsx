import { shop } from '../data';
import { shortDate, type Earned } from '../store';
import { HappyReceipt } from './HappyReceipt';
import { ResultList } from './ResultList';
import { BestPick } from './Items';
import { BackArrow, Screen } from './Screen';
import { ShopDay } from './ShopName';

/** An earlier receipt with the result of its day, on top of the coin jar. */
export function OpenedReceipt({ receipt }: { receipt: Earned }) {
  const { result } = receipt;
  const from = shop(receipt.shop).name;
  const title = <ShopDay id={receipt.shop} day={shortDate(receipt.date)} room={236} letters={22} weight={600} />;
  const label = `${from} receipt, ${shortDate(receipt.date)}`;
  if (!result.items.length) {
    return (
      <Screen name="opened best-pick floor" label={label}>
        <BackArrow home="jar" />
        {/* "Receipt added!" was another day */}
        {result.unknown ? <h1 className="title">{title}</h1> : <><p className="title">{title}</p><BestPick id={receipt.shop} /></>}
        <HappyReceipt result={result} />
      </Screen>
    );
  }
  return (
    <Screen name="opened floor" label={label}>
      <BackArrow home="jar" />
      <h1 className="title">{title}</h1>
      <svg className="rope" aria-hidden="true" viewBox="0 0 390 40" preserveAspectRatio="none" fill="none">
        <path d="M-4 6Q195 28 394 6" stroke="#4A1030" strokeWidth="3" />
      </svg>
      <ResultList result={result} pegged />
    </Screen>
  );
}
