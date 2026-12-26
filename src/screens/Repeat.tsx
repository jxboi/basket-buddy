import { useEffect, useRef } from 'react';
import { HangingReceipt } from '../art/Receipts';
import { shop } from '../data';
import { go } from '../router';
import { getState, mustAsk, repeated, shortDate, useApp } from '../store';
import { MainButton, Screen } from './Screen';

/** A receipt that was sent before says hello. It earns nothing, and its savings are still there to see. */
export function Repeat() {
  const first = repeated(useApp());
  const hanging = useRef<HTMLButtonElement>(null);
  const moves = useRef<Animation[]>([]);
  useEffect(() => {
    moves.current = hanging.current?.getAnimations({ subtree: true }) ?? [];
  }, []);
  // The swing and the wave each start again only when they are over, so a quick second poke never makes them jump
  const poke = () => moves.current.forEach(move => move.playState === 'finished' && move.play());
  if (!first) return null; // The app is already on its way to the savings
  const from = shop(first.shop).name;
  const day = shortDate(first.date);
  return (
    <Screen name="repeat floor" label="We've met">
      <div className="bubble">
        <h1>Hey, we've met!</h1>
        <p>My {first.coins} coins are in your jar</p>
        <svg aria-hidden="true" viewBox="0 0 54 40"><path d="M4 0H46Q34 14 44 38Q12 28 4 0Z" fill="#FFFFFF" /></svg>
      </div>
      <i className="gap" />
      <button ref={hanging} type="button" className="hang" aria-label={`Your ${from} receipt of ${day}, on the line. Poke it for a wave`} onClick={poke}>
        <HangingReceipt from={from} day={day} />
      </button>
      <i className="gap last" />
      <MainButton onClick={() => go(mustAsk(getState()) ? 'question' : 'savings')}>See my savings</MainButton>
    </Screen>
  );
}
