import { useContext, useEffect, useState } from 'react';
import { PickPhoto, PickShelf } from './PhotoPicker';
import { Animal } from '../art/Animal';
import { Basket } from '../art/Grocery';
import { shop, tipsFor } from '../data';
import { useHello } from '../hello';
import { start, useLetters, widthOf } from '../names';
import { go } from '../router';
import { shelf } from '../shelf';
import { seenShop, totalCoins, useApp } from '../store';
import { useAccount } from '../account';
import { TESTER } from '../tester';
import { CoinTag } from './CoinTag';
import { MainButton, Screen } from './Screen';
import { greeting } from './SignIn';

/** The room for a line of the heading and of the small print, in design pixels. */
const LINES = { say: [320, 40, 700], sub: [330, 20, 500] } as const;

export function Opening() {
  const pick = useContext(PickPhoto);
  const pickShelf = useContext(PickShelf);
  useLetters();
  const state = useApp();
  const { shelves } = useAccount();
  const [pokes, setPokes] = useState(0);
  // Once, right after signing in
  const [welcome] = useState(() => greeting.say);
  useEffect(() => {
    greeting.say = '';
    // Letters from a shelf that was left
    delete shelf.typed;
  }, []);
  // The tips have invented prices, so a tester never sees them
  const tips = TESTER ? [] : tipsFor(state.off);
  const tipping = pokes > 0 && tips.length > 0;
  // What the app does comes first, in other words each time
  const hello = { grocery: 'receipt', say: useHello(!tipping && !welcome), sub: '' } as const;
  // Each poke brings a tip, and they go round. With no tip left, the receipt only jumps.
  const tip = tipping ? tips[(pokes - 1) % tips.length]! : hello;
  /** With the names the shopper gave. A long one gets shorter, so that the lines stay as many. */
  const written = (line: 'say' | 'sub') => {
    const [room, size, weight] = LINES[line];
    const measure = widthOf(size, weight);
    return ('names' in tip ? tip.names : []).reduce((text, id) => {
      const [printed, { name }] = [shop(id).name, seenShop(id)];
      const before = line === 'say' ? 'at ' : text.replace(printed, '');
      return name === printed || !text.includes(printed) ? text : text.replace(printed, () => start(name, room - measure(before), measure));
    }, tip[line] as string);
  };
  return (
    <Screen name="opening floor" label="Basket Buddy">
      <header>
        <CoinTag coins={totalCoins(state)} />
        <button type="button" className="animal-button" aria-label={`Your ${state.animal}. Open your profile`} onClick={() => go('profile/receipts')}>
          <Animal id={state.animal} />
        </button>
      </header>
      <div className="opening-message" aria-live="polite" aria-atomic="true">
        <h1>{(tip === hello && welcome) || written('say')}</h1>
        {tip.sub && <p>{written('sub')}</p>}
      </div>
      <button type="button" className="poke" aria-label={tips.length ? 'The basket. Poke for a price tip' : 'The basket'} onClick={() => setPokes(n => n + 1)}>
        <Basket holds={tip.grocery} pokes={pokes} />
      </button>
      <MainButton onClick={pick}>Snap my receipt</MainButton>
      {shelves && <button type="button" className="or-shelf" onClick={() => (state.visit ? pickShelf('camera') : go('shelf'))}>or <u>snap a shelf</u></button>}
    </Screen>
  );
}
