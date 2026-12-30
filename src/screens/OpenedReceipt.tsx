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
  const date = shortDate(receipt.date);
  const upload = receipt.dateSource === 'upload';
  const year = receipt.date.slice(0, 4);
  const uploadDate = year === String(new Date().getFullYear()) ? date : `${date} ${year}`;
  const note = `Uploaded ${uploadDate} · Purchase date unknown`;
  const label = `${from} receipt, ${upload ? note : date}`;
  return (
    <Screen name="opened floor" label={label}>
      <BackArrow home={home} />
      {upload ? (
        <div className="uploaded-title">
          <h1 className="title">{from}</h1>
          <p>{note}</p>
        </div>
      ) : (
        <h1 className="title"><ShopDay id={receipt.shop} day={date} room={236} letters={22} weight={600} /></h1>
      )}
      <svg className="rope" aria-hidden="true" viewBox="0 0 390 40" preserveAspectRatio="none" fill="none">
        <path d="M-4 6Q195 28 394 6" stroke="#4A1030" strokeWidth="3" />
      </svg>
      <ResultList result={result} pegged />
    </Screen>
  );
}
