import { useEffect, useRef, useState } from 'react';
import { enter, sendCode, type Problem } from '../account';
import { Animal } from '../art/Animal';
import { CrossIcon } from '../art/Icons';
import { useKeyboard } from '../keyboard';
import { go, homeOfSignIn, isAt, returnTo } from '../router';
import { getState, signIn, update } from '../store';
import { TESTER } from '../tester';
import { BackArrow, Screen } from './Screen';

// A tester signs in to the server, see account.ts. With the samples it is a try-out: nothing is sent, and all of it stays on this device.

export const TRY_OUT = 'This is a try-out. Nothing is sent, and any six numbers work';

/** What was typed, only for as long as the app is open. */
export const typed = { address: '' };

/** What the basket says next, once. */
export const greeting = { say: '' };

const isAddress = (text: string) => /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]+$/.test(text);

/** Long enough to see the sixth number arrive. */
const LAST_NUMBER = 400;

const SENDING: Record<Problem, string> = {
  failed: "I can't send it right now", 'too-many': "That's enough codes for now. Try again in an hour",
  wrong: "I can't send it right now", old: "I can't send it right now",
};
const TRYING: Record<Problem, string> = {
  wrong: "That's not it. Try again", old: 'That code is too old. Send it again', 'too-many': 'Too many tries. Send it again', failed: "I can't check it right now. Try again",
};

function done(known: boolean, join: () => void) {
  const home = homeOfSignIn();
  returnTo(home, () => {
    typed.address = '';
    if (home === '') greeting.say = known ? 'Welcome back!' : 'Your receipts are safe now';
    join();
  });
}

/** One page for signing in and signing up. */
export function SignIn() {
  const [address, setAddress] = useState(typed.address);
  const [busy, setBusy] = useState(false);
  const [trouble, setTrouble] = useState<Problem | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const { lift } = useKeyboard(field);
  const ready = isAddress(address.trim()) && !busy;
  const send = async () => {
    if (!ready) return;
    typed.address = address.trim();
    setTrouble(null);
    if (TESTER) {
      setBusy(true);
      const problem = await sendCode(typed.address);
      setBusy(false);
      if (problem) return setTrouble(problem);
      if (!isAt('sign-in')) return; // The shopper left in the meantime
    }
    go('sign-in/code');
  };
  return (
    <Screen name={`sign-in floor${lift ? ' typing' : ''}`} label="Keep your receipts">
      <button type="button" className="icon-button" aria-label="Close" onClick={() => returnTo(homeOfSignIn())}><CrossIcon /></button>
      <span className="hello-animal" role="img" aria-label="A dog with a receipt in its mouth"><Animal id="dog" /></span>
      <h1>Keep your receipts</h1>
      <p className="under">Don't bin it, scan it</p>
      <form
        noValidate
        onSubmit={e => {
          e.preventDefault();
          send();
        }}
      >
        <input
          ref={field} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} maxLength={254}
          aria-label="Your email" placeholder="Your email" value={address} onChange={e => setAddress(e.target.value)}
        />
        <button type="submit" className="main-button" aria-disabled={!ready}>Send me a code</button>
      </form>
      <p className="trouble" role="status">{trouble && SENDING[trouble]}</p>
      <button type="button" className="link" onClick={() => go('sign-in/terms')}>Terms and privacy</button>
    </Screen>
  );
}

export function Code() {
  const [address] = useState(typed.address);
  const [code, setCode] = useState('');
  const [again, setAgain] = useState<'' | 'sending' | 'sent'>('');
  const [trouble, setTrouble] = useState('');
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => field.current!.focus({ preventScroll: true }), []);
  useEffect(() => {
    if (code.length < 6) return;
    let here = true;
    const timer = setTimeout(async () => {
      if (!TESTER) return done(getState().account !== null, () => update(signIn));
      const answer = await enter(address, code);
      // The code is used up now, so it counts also when the shopper is on the way out
      if ('join' in answer) return isAt('sign-in/code') ? done(answer.known, answer.join) : answer.join();
      if (!here) return;
      setTrouble(TRYING[answer.problem]);
      setCode('');
    }, LAST_NUMBER);
    return () => {
      here = false;
      clearTimeout(timer);
    };
  }, [code]);
  const resend = async () => {
    if (again === 'sending') return;
    setTrouble('');
    setCode('');
    if (TESTER) {
      setAgain('sending');
      const problem = await sendCode(address);
      if (problem) {
        setAgain('');
        return setTrouble(SENDING[problem]);
      }
    }
    setAgain('sent');
  };
  return (
    <Screen name="sign-in step floor" label="Check your email">
      <BackArrow home="sign-in" />
      <h1>Check your email</h1>
      <p>We sent six numbers to <span className="address">{address}</span></p>
      <div className="code">
        {Array.from({ length: 6 }, (_, i) => <span key={i} aria-hidden="true" className={i === code.length ? 'next' : undefined}>{code[i]}</span>)}
        {/* One field over all six, so that a phone can fill them in at once */}
        <input
          ref={field} type="text" inputMode="numeric" autoComplete="one-time-code" aria-label="The six numbers" readOnly={code.length === 6}
          value={code}
          onChange={e => {
            setTrouble('');
            setCode(e.target.value.replace(/\D/g, '').slice(0, 6));
          }}
        />
      </div>
      <p className="trouble" role="status">{trouble}</p>
      <button type="button" className="link" onClick={resend}><span aria-live="polite">{again === 'sent' ? 'Sent' : 'Send it again'}</span></button>
      {!TESTER && <p className="small">{TRY_OUT}</p>}
    </Screen>
  );
}

const TERMS = [
  ['What we keep', 'Your email, your receipts, coins and likes, so that they come back when you sign in.'],
  ['What we never keep', "The photo of a receipt. AI reads it, and we don't keep it."],
  ['What we never do', 'Sell it, or send you ads.'],
  ['Your choice', 'Delete your account, and all of it is deleted. The prices stay, and nothing says whose receipt they came from. So does the mail with your code, in our mailbox.'],
] as const;

export function Terms() {
  return (
    <Screen name="sign-in step terms" label="Terms and privacy">
      <BackArrow home="sign-in" />
      <h1>Terms and privacy</h1>
      {TESTER ? <dl>{TERMS.map(([title, text]) => <div key={title}><dt>{title}</dt><dd>{text}</dd></div>)}</dl> : <p>This is a try-out. Nothing you do here leaves this phone.</p>}
    </Screen>
  );
}
