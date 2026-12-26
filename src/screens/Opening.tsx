import { useState } from 'react';
import { Dog } from '../art/Dog';
import { Basket } from '../art/Grocery';
import { JarIcon } from '../art/Icons';
import { TIPS } from '../data';
import { go } from '../router';
import { totalCoins, useApp } from '../store';
import { MainButton, Screen } from './Screen';

export function Opening() {
  const coins = totalCoins(useApp());
  const [pokes, setPokes] = useState(0);
  const tip = TIPS[pokes % TIPS.length]!;
  return (
    <Screen name="opening floor" label="Today's tip">
      <header>
        <button type="button" className="coin-tag" aria-label={`${coins} coins. Open the coin jar`} onClick={() => go('jar')}>
          <JarIcon empty={!coins} />
          {coins}
        </button>
        <button type="button" className="dog-button" aria-label="Your dog. Open your profile" onClick={() => go('profile')}>
          <Dog />
        </button>
      </header>
      <i className="gap" />
      <div className="bubble" aria-live="polite">
        <h1>{tip.say}</h1>
        <p>{tip.sub}</p>
        <svg aria-hidden="true" viewBox="0 0 54 40"><path d="M4 0H46Q34 14 44 38Q12 28 4 0Z" fill="#FFFFFF" /></svg>
      </div>
      <i className="gap" />
      <button type="button" className="poke" aria-label="The basket. Poke for another tip" onClick={() => setPokes(n => n + 1)}>
        <Basket holds={tip.grocery} pokes={pokes} />
      </button>
      <i className="gap last" />
      <MainButton onClick={() => go('camera')}>Snap my receipt</MainButton>
    </Screen>
  );
}
