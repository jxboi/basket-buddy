import { useEffect, type ComponentType } from 'react';
import { SAMPLE_RECEIPT } from './data';
import { go, isStrayTap, useRoute, type Route } from './router';
import { compare } from './savings';
import { Camera } from './screens/Camera';
import { CoinJar } from './screens/CoinJar';
import { Coins } from './screens/Coins';
import { Items } from './screens/Items';
import { Loading } from './screens/Loading';
import { Opening } from './screens/Opening';
import { Profile } from './screens/Profile';
import { Savings } from './screens/Savings';
import { firstState, update, useApp, type State } from './store';

const SCREENS: Record<Route, ComponentType> = {
  '': Opening,
  camera: Camera,
  loading: Loading,
  coins: Coins,
  savings: Savings,
  items: Items,
  profile: Profile,
  jar: CoinJar,
};

/** Screens about a receipt need one. Without it, for example after "Start over", they lead back. */
function allowed(route: Route, state: State): Route {
  const needsTrip = route === 'loading' || route === 'coins' || route === 'savings' || route === 'items';
  if (needsTrip && !state.trip) return '';
  if (route === 'items' && !compare(SAMPLE_RECEIPT, state.awake).saving) return 'savings';
  return route;
}

export function App() {
  const wanted = useRoute();
  const route = allowed(wanted, useApp());
  useEffect(() => {
    if (route !== wanted) go(route, { replace: true });
  }, [route, wanted]);

  const Current = SCREENS[route];
  const startOver = () => {
    update(firstState);
    go('');
  };
  return (
    <>
      <div
        className="phone"
        onClickCapture={e => {
          if (isStrayTap(e.nativeEvent)) e.stopPropagation();
        }}
      >
        <Current />
      </div>
      <aside className="test-control" aria-label="Test control">
        <h2>Test control</h2>
        <p>Prices are samples. Every price, coin and date here is made up.</p>
        <button type="button" onClick={startOver}>Start over</button>
      </aside>
    </>
  );
}
