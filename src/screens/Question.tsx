import { useState } from 'react';
import { Basket } from '../art/Grocery';
import { pictureFor } from '../data';
import { go } from '../router';
import { amount } from '../savings';
import { answer, tripQuestion, tripReceipt, update, useApp } from '../store';
import { MainButton, Screen } from './Screen';

/** The basket asks about the one item it could not read for certain. */
export function Question() {
  const state = useApp();
  const [pokes, setPokes] = useState(0);
  const unclear = tripQuestion(state);
  if (!unclear) return null; // The app is already on its way to the list
  const item = tripReceipt(state).items.find(i => i.id === unclear.id)!;
  const say = (sure: boolean) => {
    update(s => answer(s, sure));
    go('items');
  };
  return (
    <Screen name={`question floor${unclear.ask.length > 24 ? ' wordy' : ''}`} label="One question">
      <div className="bubble">
        {/* A number stays with its unit when the line breaks */}
        <h1>Is this the {unclear.ask.includes('\u00a0') ? unclear.ask : unclear.ask.replace(' ', '\u00a0')}?</h1>
        <p><span>{unclear.printed}</span> <span>{amount(item.paid)}</span></p>
        <svg aria-hidden="true" viewBox="0 0 54 40"><path d="M4 0H46Q34 14 44 38Q12 28 4 0Z" fill="#FFFFFF" /></svg>
      </div>
      <i className="gap" />
      <button type="button" className="poke" aria-label={`The basket, holding the ${unclear.ask}`} onClick={() => setPokes(n => n + 1)}>
        <Basket holds={pictureFor(item)} pokes={pokes} asking />
      </button>
      <i className="gap last" />
      <div className="answers">
        <MainButton onClick={() => say(true)}>Yes</MainButton>
        <MainButton onClick={() => say(false)}>No</MainButton>
      </div>
    </Screen>
  );
}
