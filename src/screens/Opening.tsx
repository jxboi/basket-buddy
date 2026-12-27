import { useState } from 'react';
import { Animal } from '../art/Animal';
import { Basket } from '../art/Grocery';
import { tipsFor } from '../data';
import { go } from '../router';
import { totalCoins, useApp } from '../store';
import { TESTER } from '../tester';
import { CoinTag } from './CoinTag';
import { MainButton, Screen } from './Screen';

/** What the app does. It says this first, every time the screen opens. */
const HELLO = { grocery: 'receipt', say: "I'll find where it's cheaper", sub: 'Show me your last receipt' } as const;

export function Opening() {
  const state = useApp();
  const [pokes, setPokes] = useState(0);
  // The tips have invented prices, so a tester never sees them
  const tips = TESTER ? [] : tipsFor(state.off);
  // Each poke brings a tip, and they go round. With no tip left, the receipt only jumps.
  const tip = pokes && tips.length ? tips[(pokes - 1) % tips.length]! : HELLO;
  return (
    <Screen name="opening floor" label="Basket Buddy">
      <header>
        <CoinTag coins={totalCoins(state)} />
        <button type="button" className="animal-button" aria-label={`Your ${state.animal}. Open your profile`} onClick={() => go('profile')}>
          <Animal id={state.animal} />
        </button>
      </header>
      <i className="gap" />
      <div className="bubble" aria-live="polite">
        <h1>{tip.say}</h1>
        <p>{tip.sub}</p>
        <svg aria-hidden="true" viewBox="0 0 54 40"><path d="M4 0H46Q34 14 44 38Q12 28 4 0Z" fill="#FFFFFF" /></svg>
      </div>
      <i className="gap" />
      <button type="button" className="poke" aria-label={tips.length ? 'The basket. Poke for a price tip' : 'The basket'} onClick={() => setPokes(n => n + 1)}>
        <Basket holds={tip.grocery} pokes={pokes} />
      </button>
      <i className="gap last" />
      <MainButton onClick={() => go('camera')}>Snap my receipt</MainButton>
    </Screen>
  );
}
