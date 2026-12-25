import { Grocery } from '../art/Grocery';
import { SAMPLE_RECEIPT, shop } from '../data';
import { go } from '../router';
import { amount, compare, less } from '../savings';
import { useApp } from '../store';
import { BackArrow, MainButton, Screen } from './Screen';

const Change = ({ from, to }: { from: number; to: number }) => (
  <span className="change">
    {amount(from)}
    <svg role="img" aria-label="to" viewBox="0 0 16 12" fill="none" stroke="#6B3420" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 6H14M10 2L14 6L10 10" />
    </svg>
    {amount(to)}
  </span>
);

const TEETH = Array.from({ length: 21 }, (_, i) => `L${346 - i * 17.3} ${i % 2 ? 16 : 4}`).join('');

export function Items() {
  const { paid, couldPay, saving, cheaper } = compare(SAMPLE_RECEIPT, useApp().awake);
  return (
    <Screen name="items floor" label="What's cheaper">
      <BackArrow home="savings" />
      <div className="list">
        <ul aria-label="Items that cost less elsewhere">
          {cheaper.map(({ item, shop: id, price, saving }) => (
            <li key={item.id}>
              <Grocery id={item.id} />
              <span className="what"><b>{item.name}</b><span>{shop(id).name}</span></span>
              <span className="money"><b>{less(saving)}</b><Change from={item.paid} to={price} /></span>
            </li>
          ))}
        </ul>
        <div className="total">
          <b>All together</b>
          <span className="money"><b>{less(saving)}</b><Change from={paid} to={couldPay} /></span>
        </div>
        <svg className="teeth" aria-hidden="true" viewBox="0 0 346 18" preserveAspectRatio="none"><path d={`M0 0H346${TEETH}Z`} fill="#FFD34E" /></svg>
      </div>
      <MainButton onClick={() => go('')}>Done</MainButton>
    </Screen>
  );
}
