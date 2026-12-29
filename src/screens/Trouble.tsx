import { useContext, useState, type ReactNode } from 'react';
import { Basket } from '../art/Grocery';
import { CrossIcon } from '../art/Icons';
import { forgetPhoto, photo, type Trouble as Kind } from '../reading';
import { go, returnTo } from '../router';
import { lookAround } from '../tester';
import { PickPhoto } from './PhotoPicker';
import { MainButton, Screen } from './Screen';

const WORDS: Record<Kind, string> = {
  'cut-off': 'Oops, the end is cut off',
  failed: "I can't read it right now",
  unopened: "I can't open this photo",
  'not-a-receipt': "I can't find a receipt",
  'too-many': "That's all for today",
};

const leave = () => returnTo('', forgetPhoto);

/** The basket says that there is no answer. The photo is still there for another try. */
export function Trouble() {
  const pickAnother = useContext(PickPhoto);
  const [kind] = useState(() => photo.trouble ?? 'failed');
  // The same photo would only fail again when it cannot be opened, or has no receipt on it
  const again = kind === 'cut-off' ? pickAnother : () => (kind === 'failed' ? go('loading', { replace: true }) : returnTo('camera', forgetPhoto));
  return (
    <Screen name="question trouble floor" label={WORDS[kind]}>
      {kind !== 'too-many' && <button type="button" className="icon-button" aria-label="Close" onClick={leave}><CrossIcon /></button>}
      <Says title={WORDS[kind]} />
      {kind === 'too-many' ? <MainButton onClick={leave}>Done</MainButton> : <MainButton onClick={again}>Try again</MainButton>}
    </Screen>
  );
}

/** For a link with a code that the server does not know. */
export const Invite = () => (
  <Screen name="question trouble floor" label="I don't know this invite">
    <Says title="I don't know this invite" sub={<><span>Ask for a new link,</span> <span>or look around first</span></>} />
    <MainButton onClick={lookAround}>Look around</MainButton>
  </Screen>
);

function Says({ title, sub }: { title: string; sub?: ReactNode }) {
  const [pokes, setPokes] = useState(0);
  return (
    <>
      <div className="bubble">
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
        <svg aria-hidden="true" viewBox="0 0 54 40"><path d="M4 0H46Q34 14 44 38Q12 28 4 0Z" fill="#FFFFFF" /></svg>
      </div>
      <i className="gap" />
      <button type="button" className="poke" aria-label="The basket, holding your receipt" onClick={() => setPokes(n => n + 1)}>
        <Basket holds="receipt" pokes={pokes} asking />
      </button>
      <i className="gap last" />
    </>
  );
}
