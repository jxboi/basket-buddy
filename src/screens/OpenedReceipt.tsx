import { shop } from '../data';
import type { Route } from '../router';
import { shortDate, type Earned } from '../store';
import { ResultList } from './ResultList';
import { BackArrow, Screen } from './Screen';
import { ShopDay } from './ShopName';

/** An earlier receipt with the result of its day, on top of the page at `home`, where it was tapped. */
export function OpenedReceipt({ receipt, home }: { receipt: Earned; home: Route }) {
  const { result } = receipt;
  const from = shop(receipt.shop).name;
  const title = <ShopDay id={receipt.shop} day={shortDate(receipt.date)} room={236} letters={22} weight={600} />;
  const label = `${from} receipt, ${shortDate(receipt.date)}`;
  return (
    <Screen name="opened floor" label={label}>
      <BackArrow home={home} />
      <h1 className="title">{title}</h1>
      <svg className="rope" aria-hidden="true" viewBox="0 0 390 40" preserveAspectRatio="none" fill="none">
        <path d="M-4 6Q195 28 394 6" stroke="#4A1030" strokeWidth="3" />
      </svg>
      <ResultList result={result} pegged />
    </Screen>
  );
}
