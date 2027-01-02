import { useContext, useState, type ReactNode } from 'react';
import { Basket } from '../art/Grocery';
import { CrossIcon } from '../art/Icons';
import type { PictureId } from '../data';
import { forgetPhoto, photo, type Trouble as Kind } from '../reading';
import { go, returnTo } from '../router';
import { shelf } from '../shelf';
import { lookAround } from '../tester';
import { PickPhoto } from './PhotoPicker';
import { MainButton, Screen } from './Screen';
import { ShelfFailed } from './Shelf';

const WORDS: Record<Kind, string> = {
  blurred: 'This photo is blurry',
  'cut-off': 'Oops, the end is cut off',
  failed: "I can't read it right now",
  unopened: "I can't open this photo",
  'not-a-receipt': 'No receipt in the photo',
  'too-many': "That's all for today",
  'too-many-labels': 'Too many labels',
  'no-size': 'I need the size too',
  'no-price': "I can't see the price",
  'no-name': "I can't tell what it is",
  unreadable: "I can't read these labels",
};
/** What a better photo of a shelf shows. */
const ADVICE: Partial<Record<Kind, string>> = {
  'too-many-labels': 'Get about 10 in the photo',
  'no-size': 'Show the size on the label',
  'no-price': 'Get the price sign in the photo',
  'no-name': 'Show the name on the label',
  unreadable: 'Go a bit closer',
};

const leave = () => returnTo('', () => {
  forgetPhoto();
  delete shelf.typed;
});

/** The basket says that there is no answer. The photo is still there for another try. */
export function Trouble() {
  const pickAnother = useContext(PickPhoto);
  const kind = photo.trouble ?? 'failed';
  const { ofShelf } = photo;
  // Another photo helps, so what a good one looks like comes along
  if (ofShelf && kind !== 'failed' && kind !== 'too-many') return <ShelfFailed title={WORDS[kind]} advice={ADVICE[kind]} onClose={leave} />;
  // The same photo would only fail again when it cannot be opened, or has no receipt on it
  const again = kind === 'failed' ? () => go(ofShelf ? 'shelf-loading' : 'loading', { replace: true }) : pickAnother;
  return (
    <Screen name="question trouble floor" label={WORDS[kind]}>
      {kind !== 'too-many' && <button type="button" className="icon-button" aria-label="Close" onClick={leave}><CrossIcon /></button>}
      <Says title={WORDS[kind]} {...(ofShelf && { holds: 'label' })} />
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

export function Says({ title, sub, holds = 'receipt', asking = true }: { title: string; sub?: ReactNode; holds?: 'receipt' | 'label' | PictureId; asking?: boolean }) {
  const [pokes, setPokes] = useState(0);
  return (
    <>
      <div className="bubble">
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
        <svg aria-hidden="true" viewBox="0 0 54 40"><path d="M4 0H46Q34 14 44 38Q12 28 4 0Z" fill="#FFFFFF" /></svg>
      </div>
      <i className="gap" />
      <button type="button" className="poke" aria-label={`The basket${holds === 'receipt' ? ', holding your receipt' : ''}`} onClick={() => setPokes(n => n + 1)}>
        <Basket holds={holds} pokes={pokes} asking={asking} />
      </button>
      <i className="gap last" />
    </>
  );
}
