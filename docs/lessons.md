# Lessons

What was found out the hard way and does not show in the code. Each was true on the day in brackets, so check before you rely on it. Add to it when something costs you an hour, and take out what no longer holds.

## Browser tests

Fails with nothing wrong in the app:

- **Something old is still running.** `npm run e2e` uses whatever it finds on ports 4173 and 4174: an old build, or a server with its own limits. Stopping `npx` leaves the `vite preview` under it running. (2026-12-28)
- **"config.webServer was not able to start".** Either a `vite preview` from this folder runs on any port, or a file has a type error, tests included. `npx tsc --noEmit` shows it. (2026-12-28)
- **Two runs at once clash.** `tests/names.spec.ts` uses fixed ports from 4200 on. One run with `--workers=8` is fine and the fastest on four cores, about 3 minutes. (2027-01-02)
- **All browser tests share one fake server,** and it remembers prices. A price from one test, or from a check by hand, can turn up in another. So give products in a new test names that no other test uses. "Your receipt adds 6 new ones" also shows only the first time. (2027-01-02)
- **A server you start yourself** with the fake reader stops after 20 photos for each code a day. `PER_CODE=100000` lifts that. (2026-12-27)
- "tap-receipt: quick taps open one saved receipt" failed once in a full run and passed alone. (2027-01-01)

Scripts that measure or tap too early:

- Wait about 300 ms after a new screen. A tap during the fade is tried again by Playwright, and that scrolls the page down to the test control. (2026-12-25)
- The white receipt takes 0.42 s to change, also after a resize, and an opened receipt first unrolls 1.5% too far. Wait 700 ms before you measure. Buttons need 400 ms after a tap. (2026-12-31)
- Chrome sends no click for a tap within about 300 ms after a flick. (2026-12-27)
- Coins are added a moment after the address says `items`. Going to another address in that moment drops the photo. (2026-12-26)
- In full Chromium a long drag sideways is the browser's own "back". (2026-12-28)

Looking for the wrong thing:

- The test control has buttons with the names of shops, so look for buttons inside `.phone`. (2026-12-25)
- `getByRole` still finds what is inside an `inert` part, unless it is also `aria-hidden`. (2026-12-28)
- Prices and names can hold a non-breaking space, as in "2 litre". (2026-12-25)
- With `?test`, moving the focus can scroll the page, so a screenshot looks cut off. (2026-12-27)

Saved state and invented answers of the server:

- Nothing is in `localStorage` until the first change. State that the app does not understand makes it start afresh, without an error. A shop that is taken off has to leave `map` as well as join `off`. `inView` is a sample receipt that has the same words as the ids of shops. (2026-12-31)
- An old price shows as old only with `old: true`, and a far shop as far only under `far`. (2026-12-31)
- In the samples, Cold Storage and Giant never turn out cheaper. An invented answer of the server can show it. (2026-12-31)

What two screen sizes do not show:

- The height matters too. Try 390×780, 412×823 and 375×667 for anything that fits itself to the screen. (2026-12-28)
- Thin lines can show at 411 and 412 wide with density 2.625, as on many Android phones, and nowhere else. (2026-12-28)
- Text less than a pixel too wide is cut with "...", while `scrollWidth` says that it fits. Compare `getBoundingClientRect()`. (2027-01-01)
- The focus frame after the browser's own "back" differs from the one after the app's arrow. (2026-12-28)

## iPhone

- With `accept="image/*"` Safari sends HEIC photos as they are. It turns them into JPEG only when the types are named and HEIC is not among them. Naming `image/heic` beside `image/*` made it turn JPEG into HEIC. Read in WebKit [267277](https://bugs.webkit.org/show_bug.cgi?id=267277) and [303803](https://bugs.webkit.org/show_bug.cgi?id=303803), not tried. (2026-12-27)

## Reading shelves

One strong AI, Gemini 4 Hydrogen, reads each photo once. The rules are in [logic.md](logic.md#6-what-does-a-photo-of-a-shelf-bring). How it got there:

| Tried | Razor shelf, 11 prices | Cost of a photo | Time |
|---|---|---|---|
| Gemini 3.5 Flash-Lite, and Claude Haiku 5.5 for the names | 1 or 2, one of them wrong | 0.7 US cents | |
| The same, and the photo read twice | 0 to 4, all right | 1.4 US cents | 15 to 18 s |
| The same, all labels asked about at once | 4 or 5, all right | 1.3 US cents | 9 to 12 s |
| **Gemini 4 Hydrogen alone** | 9 or 10, all right | 3.6 to 3.9 US cents | 14 to 18 s |
| GPT-6.1 Terra alone | 4 or 5, all right | 1.3 US cents | 14 s |

Both single AIs also read one label of chips right each time. No other shelf was tried with them. (2027-01-02)

What Gemini 4 Hydrogen still gets wrong:

- It calls a blurred last day of an offer clear.
- It sometimes takes a word of the name from the pack.
- Only sizes and numbers are checked against the label, so a wrong word in a name passes.

What the earlier, weaker AIs did, and a new one may do again:

- They called misread labels clear, and made up bar codes and sizes that nobody can read on the photo.
- A second AI that gets only the words agrees with a misreading. It cannot see the photo.
- They gave a product that was out of stock the price of the label beside it.
- The same photo gives other answers from run to run. One good run proves little, so try each photo at least twice.

About the labels:

- FairPrice prints its own number of 8 digits under small bars. It is not a bar code.
- A label can say the count in two places, such as "5S+1S" and "6S", and "HYD 5" is a name, not five pieces.
- "2 prices added" counts only new or changed prices at that shop. It does not say how many labels were read. The log has both.
- The log has only totals. Names, and why a label was left out, show only in `bun run try --shelf`.

Things with no size on the label, such as pens, do not count any more. That came with the change to one AI, and the owner agreed.

## Other services

- **Gemini** can refuse a whole request with "400 INVALID_ARGUMENT" when the shape of the answer lists many allowed values. People report it from about 100 on. Names in the text of the question avoid it. The fake reader never shows this. (Read, 2027-01-01)
- **OpenRouter** answers 402 also when the key's own limit is reached, or when money is held back for requests that still run. It does not prove that the credit is gone. (2027-01-01)
- **OneMap** tokens last about 3 days and go into `Authorization` without "Bearer". (Read in other projects, 2026-12-28)
- **Overture Maps**, where the list of shops comes from, has closed shops, double entries and missing branches. The chains were picked by hand for that reason. (2027-01-02)
- **Tailscale** as an app on a Mac: if the Terminal does not know `tailscale`, the command is `/Applications/Tailscale.app/Contents/MacOS/Tailscale`, without `sudo`. (2026-12-28)
