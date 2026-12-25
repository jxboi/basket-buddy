import { ProudReceipt, TwoReceipts } from '../art/Receipts';
import { SAMPLE_RECEIPT } from '../data';
import { go } from '../router';
import { compare, dollars } from '../savings';
import { useApp } from '../store';
import { MainButton, Screen } from './Screen';

export function Savings() {
  const { paid, couldPay, saving } = compare(SAMPLE_RECEIPT, useApp().awake);
  if (!saving) {
    return (
      <Screen name="savings floor" label="Your savings">
        <h1 className="praise">Good shop! <small>Nothing cheaper nearby</small></h1>
        <ProudReceipt paid={paid} />
        <MainButton onClick={() => go('')}>Done</MainButton>
      </Screen>
    );
  }
  return (
    <Screen name="savings floor" label="Your savings">
      <h1>Same groceries,<br />{dollars(saving)} less</h1>
      <TwoReceipts paid={paid} couldPay={couldPay} onOpen={() => go('items')} />
      <MainButton onClick={() => go('items')}>See what's cheaper</MainButton>
    </Screen>
  );
}
