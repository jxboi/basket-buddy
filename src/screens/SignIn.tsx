import { useEffect, useRef, useState } from 'react';
import { Animal } from '../art/Animal';
import { CrossIcon } from '../art/Icons';
import { go, homeOfSignIn, returnTo } from '../router';
import { signIn, update } from '../store';
import { BackArrow, Screen } from './Screen';

// A try-out: there is no server, nothing is sent, and all of it stays on this device

export const TRY_OUT = 'This is a try-out. Nothing is sent, and any six numbers work';

/** What was typed, only for as long as the app is open. It is never kept on the device. */
export const typed = { address: '' };

const isAddress = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);

/** Long enough to see the sixth number arrive. */
const LAST_NUMBER = 400;

function done() {
  returnTo(homeOfSignIn(), () => {
    typed.address = '';
    update(signIn);
  });
}

/** One page for signing in and signing up. */
export function SignIn() {
  return (
    <Screen name="sign-in floor" label="Keep your receipts">
      <button type="button" className="icon-button" aria-label="Close" onClick={() => returnTo(homeOfSignIn())}><CrossIcon /></button>
      <span className="hello-animal" role="img" aria-label="A dog with a receipt in its mouth"><Animal id="dog" /></span>
      <h1>Keep your receipts</h1>
      <p>Don't bin it, scan it</p>
      <div className="ways">
        <button type="button" onClick={done}>Continue with Apple</button>
        <button type="button" onClick={done}>Continue with Google</button>
        <button type="button" onClick={() => go('sign-in/email')}>Continue with email</button>
      </div>
      <button type="button" className="link" onClick={() => go('sign-in/terms')}>Terms and privacy</button>
    </Screen>
  );
}

export function Email() {
  const [address, setAddress] = useState(typed.address);
  const ready = isAddress(address.trim());
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => field.current!.focus({ preventScroll: true }), []);
  const send = () => {
    if (!ready) return;
    typed.address = address.trim();
    go('sign-in/code');
  };
  return (
    <Screen name="sign-in step floor" label="Your email">
      <BackArrow home="sign-in" />
      <h1>Your email</h1>
      <form
        noValidate
        onSubmit={e => {
          e.preventDefault();
          send();
        }}
      >
        <input
          ref={field} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} maxLength={254}
          aria-label="Your email" placeholder="mei@example.com" value={address} onChange={e => setAddress(e.target.value)}
        />
        <button type="submit" className="main-button" aria-disabled={!ready}>Send me a code</button>
      </form>
    </Screen>
  );
}

export function Code() {
  const [address] = useState(typed.address);
  const [code, setCode] = useState('');
  const [again, setAgain] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => field.current!.focus({ preventScroll: true }), []);
  useEffect(() => {
    if (code.length < 6) return;
    const timer = setTimeout(done, LAST_NUMBER);
    return () => clearTimeout(timer);
  }, [code]);
  return (
    <Screen name="sign-in step floor" label="Check your email">
      <BackArrow home="sign-in/email" />
      <h1>Check your email</h1>
      <p>We sent six numbers to <span className="address">{address}</span></p>
      <div className="code">
        {Array.from({ length: 6 }, (_, i) => <span key={i} aria-hidden="true" className={i === code.length ? 'next' : undefined}>{code[i]}</span>)}
        {/* One field over all six, so that a phone can fill them in at once */}
        <input
          ref={field} type="text" inputMode="numeric" autoComplete="one-time-code" aria-label="The six numbers"
          value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
        />
      </div>
      <button type="button" className="link" onClick={() => setAgain(true)}><span aria-live="polite">{again ? 'Sent' : 'Send it again'}</span></button>
      <p className="small">{TRY_OUT}</p>
    </Screen>
  );
}

export function Terms() {
  return (
    <Screen name="sign-in step floor" label="Terms and privacy">
      <BackArrow home="sign-in" />
      <h1>Terms and privacy</h1>
      <p>This is a try-out. Nothing you do here leaves this phone.</p>
    </Screen>
  );
}
