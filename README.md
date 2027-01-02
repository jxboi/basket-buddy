# Basket Buddy

Snap a supermarket receipt and see what the same groceries could have cost at another shop. Early prototype. Every price, coin and date is an invented sample, except for invited testers, whose real receipts are read by the small server in `server/`. Not affiliated with any supermarket.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```sh
npm install
npm run dev
```

Open the address it prints. On a computer the app sits in a phone frame. Add `?test` to the address, before any `#`, for the test control beside it: pick which sample receipt to snap, make the next photo a bad one, add 1000 coins, start over, or start as a new shopper with no receipts. Each sample receipt earns coins once, until you start over.

To try it on your phone, run `npm run dev -- --host` and open the "Network" address on a phone that uses the same wifi. With `?test` the test control is below the app, one scroll down.

## Run the server

It needs [Bun](https://bun.sh) 1.4 or newer. The fake reader answers with sample receipts, so no key is needed:

```sh
cd server
bun install
READER=fake bun start
```

The page where the owner corrects short names is at http://localhost:3001. It fills up when receipts with new names are sent.

Then, from the main folder in another window, start an app that knows where the server is:

```sh
VITE_API_URL=http://localhost:3000 npm run dev
```

Open the address it prints with `?try=test` at the end to be a tester, or `?try=test&test` to choose what the fake reader sees. To be a normal visitor again, clear the site's data in the browser.

With the fake reader there is also a stand-in mailbox. Sign in with any invented address: no mail is sent, and the code is always 123456.

For testers, “Snap my receipt” explains what happens to a photo the first time. Press “OK” to open the phone’s picker on iPhone and iPad, the camera or photos menu on Android, or the file picker on a computer. Try a generated JPEG, PNG or WebP. With the fake reader the choice in the test control determines the result. Without an invite the sample camera stays on screen and no file is requested.

`bun run try <folder>` reads every photo in a folder, `bun run try --shelf "Popular at Bedok Mall" <folder>` does it for photos of shelves, and all settings are explained in `server/.env.example`. Setting up the real server is in [docs/mac-mini.md](docs/mac-mini.md).

## Map data

The shops, malls, areas and streets that "Which shop?" suggests are in `src/places.json`. `python3 scripts/places.py` brings the streets and the branches of each chain up to date, and says at its top how to add a mall or a chain.

- Shops, malls and streets: [Overture Maps](https://overturemaps.org), places theme, under [CDLA Permissive 2.0](https://cdla.dev/permissive-2-0/). Some come from Foursquare, Copyright 2024 Foursquare Labs, Inc., under [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0). They were filtered and shortened.
- Areas: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, from the divisions theme of Overture Maps. So `src/places.json` is under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/).

## Publish it

Every push to `main` publishes the app to GitHub Pages at https://jxboi.github.io/basket-buddy/, through `.github/workflows/pages.yml`. With the test control: https://jxboi.github.io/basket-buddy/?test. In the repository's settings, under Pages, the source must be "GitHub Actions". The variable `API_URL` tells the app where the server is. Without it everybody gets the samples.

## Test it

```sh
npm test                          # the sums, the map and the coins
npx playwright install chromium   # once, to get a browser
npm run e2e                       # every feature, by touch, at 390×844 and 320×568. Needs Bun for the server
(cd server && bun install && bun test)   # the server
npm run build                     # type check, and build into dist/
```

`npm run e2e` builds the app and serves it on port 4173, with the server and its fake reader on ports 4174 and 4175. If something is already running there, it tests that instead.

When you script taps yourself, wait a quarter of a second after a new screen appears. The app ignores quicker ones, because they are usually the second half of a double tap.

## Try the mock-ups

The approved screens are also there as loose pages. Open `docs/mockups/play/1-open.html` in a browser and tap through from there.
