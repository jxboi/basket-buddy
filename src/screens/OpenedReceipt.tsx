import { useEffect, useRef } from 'react';
import { BinIcon } from '../art/Icons';
import { go, isAt, returnTo, type Route } from '../router';
import { deleteReceipt, seenShop, shortDate, update, type Earned } from '../store';
import { ResultList } from './ResultList';
import { BackArrow, Screen } from './Screen';
import { DeleteReceipt } from './Sheets';
import { ShopDay } from './ShopName';

interface OpenedProps {
  receipt: Earned;
  /** Its own address. */
  at: Route;
  /** The page where it was tapped. */
  home: Route;
  /** Where the shopper is once it is deleted, when that page goes too. */
  after?: Route;
  /** The sheet that asks before deleting is open. */
  asking: boolean;
}

/** An earlier receipt with the result of its day, on top of the page at `home`. */
export function OpenedReceipt({ receipt, at, home, after = home, asking }: OpenedProps) {
  const bin = useRef<HTMLButtonElement>(null);
  // The keyboard goes on from the button that opened the sheet
  const asked = useRef(asking);
  useEffect(() => {
    if (asked.current && !asking) bin.current!.focus({ preventScroll: true });
    asked.current = asking;
  }, [asking]);
  const { result } = receipt;
  const from = seenShop(receipt.shop).name;
  const date = shortDate(receipt.date);
  const upload = receipt.dateSource === 'upload';
  const year = receipt.date.slice(0, 4);
  const uploadDate = year === String(new Date().getFullYear()) ? date : `${date} ${year}`;
  const note = `Uploaded ${uploadDate} · Purchase date unknown`;
  const label = `${from} receipt, ${upload ? note : date}`;
  return (
    <Screen name="opened floor" label={label}>
      <div className="behind" inert={asking}>
        <BackArrow home={home} />
        <button ref={bin} type="button" className="icon-button bin" aria-label="Delete receipt" onClick={() => isAt(at) && go(`${at}/delete` as Route)}>
          <BinIcon />
        </button>
        {upload ? (
          <div className="uploaded-title">
            <h1 className="title">{from}</h1>
            <p><span>Uploaded {uploadDate}</span><span className="spoken"> · </span><span>Purchase date unknown</span></p>
          </div>
        ) : (
          <h1 className="title"><ShopDay id={receipt.shop} day={date} room={236} letters={22} weight={600} /></h1>
        )}
        <svg className="rope" aria-hidden="true" viewBox="0 0 390 40" preserveAspectRatio="none" fill="none">
          <path d="M-4 6Q195 28 394 6" stroke="#4A1030" strokeWidth="3" />
        </svg>
        <ResultList from={receipt.shop} result={result} pegged />
      </div>
      {asking && <DeleteReceipt home={at} onDelete={() => returnTo(after, () => update(s => deleteReceipt(s, receipt.id)))} />}
    </Screen>
  );
}
