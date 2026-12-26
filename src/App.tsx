import { useEffect, useState } from 'react';
import { RECEIPT_IDS, RECEIPTS, shop } from './data';
import { go, isAt, isStrayClick, isStrayPress, useRoute, type Route } from './router';
import { savingOf } from './savings';
import { Camera } from './screens/Camera';
import { CoinJar } from './screens/CoinJar';
import { Items } from './screens/Items';
import { Loading } from './screens/Loading';
import { Opening } from './screens/Opening';
import { Profile } from './screens/Profile';
import { Question } from './screens/Question';
import { Repeat } from './screens/Repeat';
import { Savings } from './screens/Savings';
import { firstState, moreShops, mustAsk, newShopper, PHOTOS, putInView, repeated, setNextPhoto, tripQuestion, tripResult, update, useApp, type State } from './store';

const RECEIPT = 'receipt/';

/** Where an address leads. Screens about a receipt need one. Without it, for example after "Start over", they lead back. */
function allowed(path: string, state: State): Route {
  switch (path) {
    case 'camera':
    case 'profile':
    case 'profile/menu':
    case 'jar':
      return path;
    case 'profile/shops':
      return moreShops(state).length ? path : 'profile';
    case 'loading':
      return state.trip ? path : '';
    case 'repeat':
      return repeated(state) ? path : allowed('savings', state);
    case 'question':
      return state.trip && tripQuestion(state) ? path : allowed('savings', state);
    case 'coins': // A screen of an earlier version
    case 'savings':
      if (!state.trip) return '';
      return mustAsk(state) ? 'question' : 'savings';
    case 'items':
      return state.trip && !mustAsk(state) && savingOf(tripResult(state)) ? path : allowed('savings', state);
  }
  if (path.startsWith(RECEIPT)) return state.receipts.some(r => RECEIPT + r.id === path) ? (path as Route) : 'jar';
  return '';
}

function Current({ route }: { route: Route }) {
  switch (route) {
    case '': return <Opening />;
    case 'camera': return <Camera />;
    case 'loading': return <Loading />;
    case 'repeat': return <Repeat />;
    case 'question': return <Question />;
    case 'savings': return <Savings />;
    case 'items': return <Items />;
    case 'profile': return <Profile />;
    case 'profile/menu': return <Profile open="menu" />;
    case 'profile/shops': return <Profile open="shops" />;
    case 'jar': return <CoinJar />;
    default: return <CoinJar opened={route.slice(RECEIPT.length)} />;
  }
}

export function App() {
  const wanted = useRoute();
  const state = useApp();
  const route = allowed(wanted, state);
  useEffect(() => {
    // Not when the app is already on its way somewhere else, as after "Start over"
    if (route !== wanted && isAt(wanted)) go(route, { replace: true });
  }, [route, wanted]);

  // The test control starts a screen afresh, also when it is already open
  const [fresh, setFresh] = useState(0);
  const open = (route: Route, change: (state: State) => State) => {
    update(change);
    setFresh(n => n + 1);
    go(route);
    scrollTo({ top: 0 }); // On a phone the test control is below the app
  };
  return (
    <>
      <div
        className="phone"
        onPointerDownCapture={e => {
          if (isStrayPress(e.nativeEvent)) e.stopPropagation();
        }}
        onClickCapture={e => {
          if (isStrayClick(e.nativeEvent)) e.stopPropagation();
        }}
      >
        <Current key={fresh} route={route} />
      </div>
      <div className="outside">
        <p>Every price, coin and date here is made up</p>
        {new URLSearchParams(location.search).has('test') && <TestControl state={state} open={open} />}
      </div>
    </>
  );
}

/** Only with `?test` in the address, so a shopper never meets it. */
function TestControl({ state, open }: { state: State; open(route: Route, change: (state: State) => State): void }) {
  return (
    <aside className="test-control" aria-label="Test control">
      <h2>Test control</h2>
      <h3 id="receipts">Receipt to snap</h3>
      <div role="group" aria-labelledby="receipts">
        {RECEIPT_IDS.map(id => (
          <button key={id} type="button" aria-pressed={state.inView === id} onClick={() => open('camera', s => putInView(s, id))}>
            {shop(RECEIPTS[id].shop).name}, {RECEIPTS[id].items.length} items
          </button>
        ))}
      </div>
      <h3 id="photo">Next photo</h3>
      <div role="group" aria-labelledby="photo">
        {PHOTOS.map(photo => (
          <button key={photo} type="button" aria-pressed={state.nextPhoto === photo} onClick={() => open('camera', s => setNextPhoto(s, photo))}>
            {photo[0]!.toUpperCase() + photo.slice(1)}
          </button>
        ))}
      </div>
      <button type="button" onClick={() => open('', firstState)}>Start over</button>
      <button type="button" onClick={() => open('', newShopper)}>Start as a new shopper</button>
    </aside>
  );
}
