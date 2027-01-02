import { useEffect, useState } from 'react';
import { forget, getAccount, useAccount } from './account';
import { type GameId, isGame, PRIZE_IDS, type PrizeId, RECEIPT_IDS, RECEIPTS, shop } from './data';
import { FAKE_IDS, FAKES, SHELF_FAKE_IDS, SHELF_FAKES } from './fakes';
import { resetHello } from './hello';
import { photo } from './reading';
import { shelf } from './shelf';
import { cameFromApp, go, homeOfSignIn, isAt, isStrayClick, isStrayPress, useRoute, type Route } from './router';
import { Camera } from './screens/Camera';
import { CoinJar } from './screens/CoinJar';
import { Game } from './screens/Game';
import { Items } from './screens/Items';
import { Loading, Reading, ShelfWalk } from './screens/Loading';
import { Opening } from './screens/Opening';
import { PhotoPicker } from './screens/PhotoPicker';
import { Profile } from './screens/Profile';
import { Question } from './screens/Question';
import { ShelfAnswer, ShelfCamera, ShelfClose, ShelfShop } from './screens/Shelf';
import { Code, SignIn, Terms, TRY_OUT, typed } from './screens/SignIn';
import { Invite, Trouble } from './screens/Trouble';
import { addTestCoins, firstState, hasAnimal, hasGame, moreShops, mustAsk, newShopper, newTester, PHOTOS, putInView, readShopRoute, receiptsFrom, setNextPhoto, TEST_COINS, tripQuestion, update, useApp, visitNow, type State } from './store';
import { invite, pretend, TESTER } from './tester';

const RECEIPT = 'receipt/';
const HISTORY = 'profile/receipts/';
const REWARD = 'jar/reward/';
const GAME = 'game/';
const RENAME = 'profile/rename/';
/** After the address of an opened receipt: the sheet that asks before it is deleted. */
const ASKING = '/delete';

/** The address without that end, when a saved receipt is open there. */
function readAsking(path: string, state: State): Route | null {
  if (!path.endsWith(ASKING)) return null;
  const under = path.slice(0, -ASKING.length);
  const opened = under.startsWith(HISTORY) || under.startsWith(RECEIPT) || readShopRoute(under, state)?.receipt !== undefined;
  return opened && allowed(under, state) === under ? (under as Route) : null;
}

/** The shop on the map that gets another name at this address. */
const readRename = (path: string, state: State) => state.map.find(id => RENAME + encodeURIComponent(id) === path);

/** A tester never sees a pretend one: they would think that their receipts are safe somewhere. */
const noAccounts = () => TESTER && !getAccount().open;

/** Where an address leads. Screens about a receipt need one. Without it, for example after "Start over", they lead back. */
function allowed(path: string, state: State): Route {
  if (readAsking(path, state)) return path as Route;
  switch (path) {
    case 'camera': return TESTER ? '' : path;
    case 'profile':
    case 'profile/menu':
    case 'profile/likes':
    case 'profile/receipts':
    case 'profile/me':
    case 'profile/animals':
    case 'jar':
      return path;
    case 'profile/shops':
      return moreShops(state).length ? path : 'profile';
    case 'profile/remove':
    case 'profile/rename':
      return state.map.length ? path : 'profile';
    case 'profile/sign-out':
    case 'profile/delete':
      return state.signedIn ? path : 'profile';
    case 'sign-in':
    case 'sign-in/terms':
      if (noAccounts()) return '';
      return state.signedIn ? homeOfSignIn() : path;
    case 'sign-in/code':
      if (noAccounts()) return '';
      // What was typed is never kept, so after a reload it has to be typed again
      return state.signedIn ? homeOfSignIn() : typed.address ? path : 'sign-in';
    case 'camera/cut-off':
      return TESTER ? '' : 'camera';
    case 'loading':
      return (TESTER ? photo.taken && photo.shelf === undefined : state.trip) ? path : '';
    case 'shelf-shop':
      return getAccount().shelves ? path : '';
    case 'shelf':
    case 'shelf-camera':
      if (!getAccount().shelves) return '';
      if (!visitNow(state)) return 'shelf-shop';
      return TESTER ? 'shelf' : path;
    case 'shelf-loading':
      return TESTER ? (photo.taken && photo.shelf !== undefined ? path : '') : visitNow(state) ? path : '';
    case 'shelf-answer':
      return shelf.result ? path : '';
    case 'trouble':
      return photo.trouble ? path : '';
    case 'invite':
      return invite.unknown ? path : '';
    case 'question':
      return state.trip && tripQuestion(state) ? path : allowed('items', state);
    case 'coins': // Screens of earlier versions
    case 'savings':
    case 'repeat':
    case 'items':
      if (!state.trip) return '';
      return mustAsk(state) ? 'question' : 'items';
  }
  if (path.startsWith(REWARD)) {
    const id = PRIZE_IDS.find(id => REWARD + id === path);
    // A game stays open there after it was unlocked, to be played
    return id && (isGame(id) || !hasAnimal(state, id)) ? `${REWARD}${id}` : 'jar';
  }
  if (path.startsWith(GAME)) {
    const id = path.slice(GAME.length);
    return isGame(id) && hasGame(state, id) ? `${GAME}${id}` : 'jar';
  }
  if (path.startsWith(HISTORY)) return state.receipts.some(r => HISTORY + r.id === path) ? (path as Route) : 'profile/receipts';
  if (path.startsWith(RECEIPT)) return state.receipts.some(r => RECEIPT + r.id === path) ? (path as Route) : 'jar';
  if (path.startsWith(RENAME)) return readRename(path, state) === undefined ? allowed('profile/rename', state) : (path as Route);
  if (!path.startsWith('profile/shop/')) return '';
  const shop = readShopRoute(path, state);
  // The page of a shop with one receipt is only there after the others were deleted on it
  const shown = shop && (shop.receipt !== undefined || receiptsFrom(state, shop.at).length > 1 || cameFromApp());
  return shown ? (path as Route) : 'profile';
}

function Current({ route: address, state }: { route: Route; state: State }) {
  const under = readAsking(address, state);
  const route = under ?? address;
  const asking = under !== null;
  if (route.startsWith(REWARD)) return <CoinJar reward={route.slice(REWARD.length) as PrizeId} />;
  if (route.startsWith(GAME)) return <Game key={route} id={route.slice(GAME.length) as GameId} />;
  if (route.startsWith(HISTORY)) return <Profile open="receipts" receipt={route.slice(HISTORY.length)} asking={asking} />;
  if (route.startsWith(RENAME)) return <Profile open="rename" naming={readRename(route, state)} />;
  const shop = readShopRoute(route, state);
  if (shop) return <Profile {...shop} asking={asking} />;
  switch (route) {
    case '': return <Opening />;
    case 'camera': return <Camera />;
    case 'loading': return TESTER ? <Reading /> : <Loading />;
    case 'shelf-shop': return <ShelfShop />;
    case 'shelf': return <ShelfClose />;
    case 'shelf-camera': return <ShelfCamera />;
    case 'shelf-loading': return TESTER ? <Reading /> : <ShelfWalk />;
    case 'shelf-answer': return <ShelfAnswer />;
    case 'trouble': return <Trouble />;
    case 'invite': return <Invite />;
    case 'question': return <Question />;
    case 'items': return <Items />;
    case 'profile': return <Profile />;
    case 'profile/menu': return <Profile open="menu" />;
    case 'profile/shops': return <Profile open="shops" />;
    case 'profile/remove': return <Profile open="remove" />;
    case 'profile/rename': return <Profile open="rename" />;
    case 'profile/receipts': return <Profile open="receipts" />;
    case 'profile/likes': return <Profile open="likes" />;
    case 'profile/me': return <Profile open="me" />;
    case 'profile/animals': return <Profile open="animals" />;
    case 'profile/sign-out': return <Profile open="sign-out" />;
    case 'profile/delete': return <Profile open="delete" />;
    case 'sign-in': return <SignIn />;
    case 'sign-in/code': return <Code />;
    case 'sign-in/terms': return <Terms />;
    case 'jar': return <CoinJar />;
    default: return <CoinJar opened={route.slice(RECEIPT.length)} asking={asking} />;
  }
}

export function App() {
  const wanted = useRoute();
  const state = useApp();
  useAccount();
  const route = allowed(wanted, state);
  useEffect(() => {
    // Not when the app is already on its way somewhere else, as after "Start over"
    if (route !== wanted && isAt(wanted)) go(route, { replace: true });
  }, [route, wanted]);

  // The test control starts a screen afresh, also when it is already open
  const [fresh, setFresh] = useState(0);
  const open = (route: Route, change: (state: State) => State) => {
    if (route === '') resetHello();
    update(change, { resetDrafts: route === '' });
    setFresh(n => n + 1);
    go(route);
    scrollTo({ top: 0 }); // On a phone the test control is below the app
  };
  const current = <Current key={fresh} route={route} state={state} />;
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
        {TESTER ? <PhotoPicker route={route}>{current}</PhotoPicker> : current}
      </div>
      <div className="outside">
        <p>{TESTER ? 'Prices were checked by hand or seen on receipts, and can be out of date' : route.startsWith('sign-in') ? TRY_OUT : 'Every price, coin and date here is made up'}</p>
        {new URLSearchParams(location.search).has('test') && (TESTER ? <TesterControl open={open} /> : <TestControl state={state} open={open} />)}
      </div>
    </>
  );
}

/** The same for a tester. It says what the server's fake reader should pretend, and a real server does not listen. */
function TesterControl({ open }: { open(route: Route, change: (state: State) => State): void }) {
  const [fake, setFake] = useState(pretend.fake);
  const [shelf, setShelf] = useState(pretend.shelf);
  return (
    <aside className="test-control" aria-label="Test control">
      <h2>Test control</h2>
      <button type="button" onClick={() => open('jar', addTestCoins)}>Add {TEST_COINS} coins</button>
      <h3 id="fake">What the fake reader sees</h3>
      <div role="group" aria-labelledby="fake">
        {FAKE_IDS.map(id => <button key={id} type="button" aria-pressed={fake === id} onClick={() => setFake((pretend.fake = id))}>{FAKES[id]}</button>)}
      </div>
      {getAccount().shelves && (
        <>
          <h3 id="fake-shelf">What it sees on a shelf</h3>
          <div role="group" aria-labelledby="fake-shelf">
            {SHELF_FAKE_IDS.map(id => <button key={id} type="button" aria-pressed={shelf === id} onClick={() => setShelf((pretend.shelf = id))}>{SHELF_FAKES[id]}</button>)}
          </div>
        </>
      )}
      <button type="button" onClick={() => {
        forget();
        open('', newTester);
      }}>Start over</button>
    </aside>
  );
}

/** Only with `?test` in the address, so a shopper never meets it. */
function TestControl({ state, open }: { state: State; open(route: Route, change: (state: State) => State): void }) {
  return (
    <aside className="test-control" aria-label="Test control">
      <h2>Test control</h2>
      <button type="button" onClick={() => open('jar', addTestCoins)}>Add {TEST_COINS} coins</button>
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
