import { useEffect, useState, type ComponentType } from 'react';
import { RECEIPT_IDS, RECEIPTS, shop } from './data';
import { go, isStrayTap, useRoute, type Route } from './router';
import { Camera } from './screens/Camera';
import { CoinJar } from './screens/CoinJar';
import { Coins } from './screens/Coins';
import { Items } from './screens/Items';
import { Loading } from './screens/Loading';
import { Opening } from './screens/Opening';
import { Profile } from './screens/Profile';
import { Question } from './screens/Question';
import { Repeat } from './screens/Repeat';
import { Savings } from './screens/Savings';
import { firstState, mustAsk, newShopper, PHOTOS, putInView, repeated, setNextPhoto, tripQuestion, tripResult, update, useApp, type State } from './store';

const SCREENS: Record<Route, ComponentType> = {
  '': Opening,
  camera: Camera,
  loading: Loading,
  coins: Coins,
  repeat: Repeat,
  question: Question,
  savings: Savings,
  items: Items,
  profile: Profile,
  jar: CoinJar,
};

/** Screens about a receipt need one. Without it, for example after "Start over", they lead back. */
function allowed(route: Route, state: State): Route {
  const result = route === 'savings' || route === 'items';
  const needsTrip = result || route === 'loading' || route === 'coins' || route === 'repeat' || route === 'question';
  if (needsTrip && !state.trip) return '';
  if (route === 'coins' && repeated(state)) return 'repeat';
  if (route === 'repeat' && !repeated(state)) return 'coins';
  if (result && mustAsk(state)) return 'question';
  if (route === 'question' && !tripQuestion(state)) return 'savings';
  if (route === 'items' && !tripResult(state).saving) return 'savings';
  return route;
}

export function App() {
  const wanted = useRoute();
  const state = useApp();
  const route = allowed(wanted, state);
  useEffect(() => {
    if (route !== wanted) go(route, { replace: true });
  }, [route, wanted]);

  const Current = SCREENS[route];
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
        onClickCapture={e => {
          if (isStrayTap(e.nativeEvent)) e.stopPropagation();
        }}
      >
        <Current key={fresh} />
      </div>
      <aside className="test-control" aria-label="Test control">
        <h2>Test control</h2>
        <p>Prices are samples. Every price, coin and date here is made up.</p>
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
    </>
  );
}
