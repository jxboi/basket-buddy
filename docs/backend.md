# Reading real receipts

The ninth item on the roadmap. The owner chose it on 2026-12-27: the smallest server that lets five to ten invited testers snap their own receipts, to learn whether people care before more is built. When something here can be simpler, make it simpler.

## The whole idea

1. A tester takes a photo in the app.
2. The app sends it to a small server on the owner's Mac Mini.
3. The server asks a vision model what is on the receipt, and looks up what the other shops ask for the same products.
4. The app shows the list it already has, now with real items and prices.

| Part | Choice |
|---|---|
| Server | TypeScript in `server/`, with Bun and Hono |
| Where it runs | The owner's Mac Mini, always on |
| Public address | Tailscale Funnel. Free, a fixed address, no domain |
| Vision model | `google/gemini-3.5-flash-lite` through OpenRouter. The name is a setting, `MODEL`, so another one can be tried |
| Prices by hand | `server/data/prices.csv`, kept by the owner |
| Prices from receipts | One SQLite file, `server/data/prices.db` |
| Accounts | Email and a code of six numbers, no password. One SQLite file, `server/data/accounts.db`, apart from the prices |
| Mail with the code | The owner's own mailbox, such as a free Gmail only for this |

The owner first chose Gemini 2.5 Flash. Google retired it on 1 December 2026 and sends its requests to 3.5 Flash-Lite, which has the same price.

How the server decides is drawn in [logic.md](logic.md), for the owner to check. That page owns the logic: which receipts are used, how a short name becomes a product, which prices are saved and which one is compared. This page owns everything around it.

## Who gets it

- **Testers** open the app with an invite link, `?try=CODE`. The app remembers the code and takes it out of the address. From then on it reads real receipts.
- **Everybody else** gets the samples, exactly as now. The public page never sends anything.
- A tester starts as a new shopper. Real and sample receipts are kept apart on the phone and never mix.
- A tester can have an account once the server has a mailbox, see [Accounts](#accounts). Before that they never meet the sign-in page, and the menu from the animal has only "Pick your animal". A pretend account would make them think that their receipts are safe somewhere.

## What is kept, and where

| What | Where | How long |
|---|---|---|
| The photo | In the memory of the server while it is read. Never written to disk or to a log | Seconds |
| Receipts, coins, likes, shops, animals, games | On the tester's phone | Until they clear it or sign out |
| The same, with the email address, for a tester who signed up | `accounts.db` | Until they delete their account |
| Which phones are signed in, as a scrambled text that signs nobody in | `accounts.db` | Until that phone signs out |
| The six numbers, and how many were sent | In the memory of the server | A day at most |
| The mail with the six numbers | In the Sent folder of the owner's mailbox | Until the owner deletes it |
| A price: product, shop, branch, price, day | The SQLite file | Until the owner deletes it |
| A price from a shelf: product, shop, the mall or street as typed, price, day, the last day of an offer | The SQLite file | Until the owner deletes it, or undoes its name |
| The shop that a tester typed last, and up to 11 before it | On the tester's phone | Until they clear it or sign out |
| A branch: shop, if the receipt names it, postal code, its point on the map | The SQLite file | Until the owner deletes it |
| A short name: shop, the line as printed, the product, its state, how often it was seen, and the day it became automatic | The SQLite file | Until the owner deletes it |
| A price whose name is not known | The SQLite file, beside its name | Until the name is known, or the owner skips it |
| A price that came in through an automatic name | The SQLite file, beside its name, so that both can be taken back | Until the owner deletes it |
| A price for history: the same, with the reason why we doubt it and the day we got it | The SQLite file, apart from the others | Until the owner deletes it |
| Addresses that sent a wrong code | In the memory of the server | An hour |
| How many photos a code sent today | The SQLite file | One day |

- A kept price says nothing about who paid it: no code, no time of day, no receipt number. Nothing kept shows that two items were on the same receipt.
- The model is asked only for the shop and its branch, the day, the currency, the total and the items. The address is that of the shop, from the top of the receipt, never one for a delivery. Only its postal code is used, and the address itself is never kept. Other numbers can stand beside it, such as the one of an outlet or a unit, so in the address only the one after "S" or "Singapore" counts, and when anything is unclear, there is none: a wrong place is worse than no distance. Names of people, card digits, member numbers and phone numbers are never asked for, sent back, kept or logged.
- Short names are kept only from shops that sell groceries. A receipt from a clothes shop or a clinic leaves none, and its branch is looked up and kept only when something on it has a name that we know.
- Requests to OpenRouter carry `provider: { data_collection: "deny", zdr: true }`. If no provider takes the model with `zdr`, use `data_collection: "deny"` alone, and say so in `docs/for-owner.md`.
- An account and the prices never meet: nothing in the one file leads to the other. So the prices stay when an account is deleted.

## The server

`GET /health` says that it runs. `POST /receipts` takes one photo and answers with:

- the shop, the day and the total
- each item: the line as printed, the product when its name is known, or nothing, the quantity and the price for one
- for each product, the best known price at every other shop, with its day and how far the shop is, and apart from them the ones that are far
- the currency, when the receipt is not from Singapore
- how many prices are new
- whether the receipt is cut off
- or one of: `blurred`, `cut-off`, `not-a-receipt`

**Reading and matching in one request.** The model gets the photo and the list of products from the price file, and answers in a fixed JSON shape. For every line it gives the full name with brand, kind and size, the number of the product in the list when all three fit, and whether it is sure.

**A picture for every item.** In the same request the AI picks one picture for each line from the list in `42-item-pictures.png`, or none when nothing fits, such as for a plastic bag. It is one short word more for each line. There are 288, for food, the home and things from other shops, such as washers, shoes and medicine. The names stand in the question, about 1,000 tokens for each photo, and not as a fixed list in the shape of the answer, because Gemini can turn the whole photo away when that list is long. The AI takes the one for that very product, such as Tomatoes, and a general one, such as Vegetables, only when the product has none of its own. A picture from the price file wins over the AI’s choice. An unknown choice counts as none. A phone that still has an earlier version open shows the packet or a drawing it knows. When neither gives a picture, the phone looks for familiar food and drink names in English or Chinese, even on saved receipts. A dish with an extra egg keeps the dish picture. An egg on its own gets the egg. Anything the phone cannot recognise gets the plain packet. The picture is only for show: it never decides a product, a name or a price. An unsure name still gets its picture.

**Short names** then go the way that is drawn in [logic.md](logic.md):

- The name table is looked at first, by shop and by the text of the line without its spaces. The column "other names" in the price file counts as approved for every shop, also for a name that waits already.
- The first name for a new line comes with the reading of the photo, in the same request. The second comes from `NAMES_MODEL`, `anthropic/claude-haiku-5.5`, through the same key. It has to be from another company than `MODEL`, so that both do not make the same mistakes.
- The second one gets only the new lines and the name of the shop as text, for a receipt all in one request: never the photo, the prices or the day, and never what the first one said. It is told that single letters can be read wrong: the owner's receipt gave "MJ HELLO" once and "M) MELO" the next time.
- Two names are the same when brand, kind and size are. The size is compared by rule, so 1 L is 1000 ml. When the words differ but may mean the same, `NAMES_MODEL` is asked once more whether they are one product, and only a clear yes counts. In the same way it says whether it is a product that we know already with that size.
- The answer for the phone waits for this at most 5 seconds. What takes longer is used from the next receipt on.
- If `NAMES_MODEL` is empty or from the same company as `MODEL`, or no provider takes it with the privacy settings, new names are left out and the log says why. They are asked about once that is solved. An `.env` that does not have the setting yet uses the usual one.
- A new product that both agree on, or that the owner names, joins the list. The price file stays his own, and the server never writes to it.
- An unsure match brings no question for testers. It is left out. The question stays in the samples.

**The owner's page** is there to correct names, and nothing waits for it. "To check" has the names that were left out, and the ones that the second AI has not answered yet, see `33-check-names.png` and `34-fix-name.png`. "Automatic" has the ones that both agreed on, the newest first, see `36-automatic-names.png`. Play with `33-check-names.html`.

- "Undo" on an automatic one takes back the prices that came in through it, and puts it under "to check". "Undo" there then has no earlier step to take back.
- The names that were seen most often come first. "Yes" and "Save" approve, "Skip" never asks again, and "Undo" takes back the last step, with every price that came in through it, until the server starts again. After approving, the prices that waited with the name go the way of section 3 in [logic.md](logic.md).
- It is a page of its own at port `NAMES_PORT`, 3001, only for this computer. The port of the app never serves it. Tailscale Serve passes it to the owner's own devices, never Funnel, and a request that came through Funnel is refused. A change is accepted only from the page itself. When its port is taken, the log says so and the app still works.

**Any shop counts.** The receipt can be from a clothes shop, a pharmacy or a cafe, not only from a supermarket. Its items are read in the same way. Only products with a name that we know are compared or kept, so a receipt with none of them ends in "Nothing to compare yet". Prices in another currency are shown, with "I only know Singapore prices" in place of that, and never compared or kept. Any paper that lists what was bought or ordered with its prices counts, such as an order confirmation or an invoice, also when only a deposit was paid. Delivery and installation charges and free gifts without a price are left out, and the total stays as printed. Only a photo without such a paper is `not-a-receipt`.

**The price of an item** is what one costs after its own discount: a discount of 0.50 on one that costs 3.00 makes it 2.50. When the price needs more than one, as in "2 for 5.00", the model says so, and it is kept only for history. Loose goods sold by weight are listed, but never compared or kept.

**A receipt that is cut off** is still read: the shop, the day if it is there, and every item whose name and price are both whole. A line that is cut through is left out, never guessed. Only when all items are missing is the answer `cut-off`. There is no total to check the items against, so its prices are kept only for history, and none count as new.

**Never trust the answer blindly.** The server checks the shape. The items must add up to the total within 5 cents, or the prices of that receipt are shown and kept only for history. The same goes for a price less than half or more than double the known one.

**How far a shop is** is drawn in [logic.md](logic.md), section 4.

- A map service turns the postal code of a branch into a point, once for each branch, and the point is kept with it. It is OneMap of the Singapore Land Authority. Since December 2026 it needs a free account, which only the owner can make: `ONEMAP_EMAIL` and `ONEMAP_PASSWORD`. Without them nothing is asked, and tips do not say how far. The fake reader has a stand-in. Only the postal code of a shop is sent there, nothing about a receipt or a tester.
- It is asked after the answer has gone to the phone, or before when it takes less than a second for all shops of a result together, so nobody waits for it. A branch without a point is tried again the next day.
- The limit is a setting, `NEAR_KM=2`. FairPrice charges the same everywhere, so its prices are kept without a branch.
- Up to 1 km the app says "600 m away", in steps of 100 m. From there it says "1.4 km away". Beyond the limit it is a small tag, "Far, 18 km". `35-how-far.png` shows both. It never says "nearby".

**Guards,** because the address is public and each photo costs a little:

- No answer without a valid code. Codes are in the server's settings, and the owner can take one away.
- After 10 wrong codes in an hour, an address gets no answer for the rest of that hour, so that codes cannot be guessed. The addresses are only in memory, never on disk or in the log.
- 20 photos a day for each code, and 100 a day in all.
- Only JPEG, PNG or WebP up to 8 MB. Only the app's own address and localhost may call it from a browser.
- The OpenRouter key is only in `server/.env` on the Mac Mini. It never reaches the app, a log or this repo.

## Photos of shelves

Price labels in any kind of shop, in place of a receipt. What counts is drawn in section 6 of [logic.md](logic.md). This is what is around it.

- **Off until it was tried.** `SHELVES=on` in `.env` turns it on, and `/health` then says `shelves`. Without it a tester never sees "or snap a shelf", and the requests below do not exist. With the fake reader it is on. The samples always have it.
- **The photo comes first, and the shop later.** `POST /shelves` takes one photo and reads its labels. It answers with what the photo misses, `too-many-labels`, `no-size`, `no-price`, `no-name` or `unreadable`, or with a random number, `waiting`.
- `POST /shelves/<that number>` brings the line that was typed, in the header `X-Shop`, encoded, and never in the address. Only now the names are checked and the prices saved. It answers with the shop, its place, how many prices were added, each product with its price and picture, and the prices at other shops as for a receipt. Or with `no-size`, or `no-shop`. Until the prices are saved the phone can break this off and send another shop.
- **What waits for the shop** is only in the server's memory: the labels that were read, the day, and the invite code, so that nobody else can use it. No photo. It is gone once the prices are saved, after an hour, or when the server starts again. Then the number is unknown, and the app says "I can't read it right now" and can send the same photo again.
- `POST /shelves` with `X-Shop` on the photo itself still does both at once, for an app that was opened before this change.
- `GET /shops` gives the shops to suggest. It needs a code like the others.
- Both kinds of photos count together: 20 a day for each code.
- Each photo is read twice at the same moment, the second time from the last row to the first, and only what both say counts. So it costs twice as much, about 1.4 US cents, and still counts as one of the photos of the day.
- The reader gets its own question and its own answer shape: for each label the name as printed, whether every letter and digit is clear, the full name, the number in the list, a picture, the price for one, an offer for everybody and its last day, whether it is by weight, the size and where it is printed, what one saves, whether the name is from the label or the pack, and what cannot be read. For the whole photo it says how many labels it sees, and whether it is one sign with one product. With more than 40 labels it gives only the clear ones, so that the answer stays short.
- When a photo brings nothing, the log says why, in numbers only: "A shelf brought nothing (too-many-labels): 190 labels seen, 0 clear". Every shelf also gets how many labels were left out for each reason, such as "(9 no size, 1 not clear)", and never a name.
- On a receipt the phone waits at most 5 seconds for new names. Here it waits for as long as the walk lasts, because on a first shelf every name is new. So the names of a shelf are asked at the same time: up to 12 labels each in a request of its own, and with more labels they share, so that at most 12 run at once. A request that breaks is asked once more. When a label then still has no answer, no new name of that photo counts, because that label may be the same product with another price. Reading and names have 30 seconds together. The time that somebody takes to type does not count. When the second AI fails and nothing is known, the app says "I can't read it right now", and the same photo can go again.
- The server counts new prices, and the phone keeps the coins. Each phone has a number of its own in the account, so that two phones add up and nothing counts twice.
- `bun run try --shelf "Popular at Bedok Mall" <folder>` shows what both AIs make of real photos, with seconds and cost. It keeps nothing, and works while `SHELVES` is off.

## Accounts

The owner chose email only on 2026-12-31. The screens are in [account-and-animals.md](account-and-animals.md), and how it decides is in [logic.md](logic.md), section 5.

- **No account is needed.** Without one everything works as before and stays on the phone.
- **The phone keeps working by itself,** also without internet. About a second after a change it sends what it has, and it looks for changes of another phone when the app opens or comes back into view.
- **The server keeps what belongs to an account as one piece** and never looks into it. It has the shops, items, prices and days of the receipts, the coins, likes, names, animals and games with their best scores: never a photo.
- **Requests:** `POST /account/code` sends the mail, `POST /account/sign-in` takes the six numbers, `GET` and `PUT /account` read and keep, `DELETE /account/phone` signs one phone out and `DELETE /account` deletes everything. All but the last two need an invite code, so that somebody whose invite was taken away can still delete their account. `GET /health` says `"accounts":true` when there is a mailbox.
- **Without a mailbox** in `.env` there are no accounts, and the log says so at the start. With the fake reader there is a stand-in: nothing is sent, the code is always 123456, and the accounts are in a file of their own, `accounts-fake.db`.
- **Never in the log:** an address, a code, or anything that an account keeps.
- **An invite that is taken away** stops the phone from sending to the account. What is on the phone stays there.

## The price file

A spreadsheet saved as CSV, so that the owner can fill it in quickly. One line for each product, an empty cell for a price nobody checked:

```csv
product,size,picture,other names,checked,FairPrice,Sheng Siong,Giant,Cold Storage
SongHe Thai Rice,5kg,Rice,SONGHE FRAGRANT RICE,2026-12-28,14.90,14.10,15.00,
```

- `picture` is one of the drawings the app has, such as Rice or Milk, with the names in `42-item-pictures.png`. Names from before, such as Kopi, Greens and Sweets, still work. When it is empty, the picture that the AI picked is used.
- `server/data/` is not in the repo. `server/prices.start.csv` is, with products and no prices, for the owner to start from. So is `server/prices.example.csv`, with the invented sample prices. They say `example` in place of a day, and such a line is never used as real.
- The server reads the file again within seconds when it changes, and names the line when something in it is wrong.
- For each product and shop the newest price counts, from the file or from a receipt. A price older than 28 days counts as old, see [when-unsure.md](when-unsure.md).
- The owner collects these prices by hand. Never scrape a supermarket site.

## In the app, for testers

- **Adding a receipt:** the app has no camera screen of its own for testers and never asks for the camera. See `38-add-receipt.png`, and play with `38-add-receipt.html`. Everything that opened the camera now does this instead, on the screen where it is: "Snap my receipt", "Snap a receipt" in the plus menu, "or snap a shelf", "Snap the next shelf", the two dashed outlines, and "Try again" when another photo is needed.
  - **On an iPhone or iPad** the tap opens the phone's own menu with Photo Library, Take Photo and Choose File. A web page cannot change that menu. The app draws nothing.
  - **On other phones** a small glass menu comes up at the bottom of the screen, above the button: "Take a photo" opens the phone's camera, and "Pick from my photos" opens the photos. Chrome on newer Android phones shows only the photos otherwise, without a camera. A tap outside, Escape and the phone's own back close it.
  - **On a computer** the tap opens the file picker.
  - **Closed without a photo:** nothing changes, and the shopper is where they were.
  - **With a photo** the walk starts at once. The photo is made smaller first, at most 2000 px on its long side, and has no location in it.
- **Before the first photo** a sheet slides up over the screen: "Your photo is read by AI, and we don't keep it. We only keep the prices and the shop." See `39-before-first-photo.png`. "OK" goes straight on: to the iPhone's menu in the same tap, or to the small menu of the app. It comes once. The phone's own back and a tap outside close it, and then it comes again next time.
- **A blurred photo, or a cut-off one without any item:** the basket says "This photo is blurry" or "Oops, the end is cut off", with "Try again" and a cross.
- **Loading:** the walk goes on until the answer is there. After 30 seconds it counts as failed.
- **The list, the hearts, the coins and "You got the best price"** work as they do now. An item without a product shows the line as printed with its picture as described above. It sits under the dotted line when there are savings. Otherwise the full list works as in [Open an earlier receipt](open-a-receipt.md). A shop the app has no drawing for gets the plain shop and its own name.
- **No prices known for anything on the receipt:** "You got the best price" would be a lie. The yellow list shows every item with what was paid, as in `40-every-item.png`. Under "You paid" is "Your receipt adds 6 new prices", or "Nothing to compare yet" when it adds none. The same receipt again says "Nothing to compare yet" and has no coin tag.
- **No shop on the receipt:** it is never a reason to stop and never a question. The receipt is called "Shop?" and has the plain shop. It is not on the map. While no other shop is there, the map keeps the dashed place for the first one.
- **The same receipt:** the same shop, day, total and items. It is noticed on the phone and earns nothing, see [same-receipt-twice.md](same-receipt-twice.md).
- **A cut-off receipt:** after the walk, if there is a whole item, the result opens from the existing read. It saves at once and earns one coin per whole item. It shows the visible item count and sum, how many of those items were compared, and “Pick another photo” below any savings. Cancelling the picker keeps the result. If there are no comparisons, the readable items and their prices are all still shown. With no whole item, the basket says “Oops, the end is cut off”. See [the cut-off design](cut-off-receipts-design.md).
- **The whole one after a cut-off one:** it is the same receipt when the shop is the same, the day is the same or missing on one of them, and every price on the cut-off one is also on the other. The whole one then takes its place on the line, and earns only the coins that the first did not. The other way round, or the same cut-off one again, earns nothing.
- **Something goes wrong:** the photo is not lost. The basket says "I can't read it right now", with "Try again" and a cross. For a photo of something else: "No receipt in the photo". For a file the phone cannot open: "I can't open this photo". "Try again" sends the same photo when the server did not answer, and asks for another one otherwise. Out of photos for the day: "That's all for today".
- **The line outside the phone** says "Prices were checked by hand or seen on receipts, and can be out of date" in place of the one about samples.

## Building it without the key

The build never has the key, a real receipt or the owner's prices. A fake reader, `READER=fake`, answers with the sample receipts, so everything can be built and tested here. What only the owner can do is in [mac-mini.md](mac-mini.md).

`bun run try <folder>` reads every photo in a folder on the owner's Mac and prints what was found, the seconds and the cost for each. That is the first thing the owner does, with about 20 real receipts, some crumpled, before anybody is invited.

## Not part of this

Accounts for people without an invite, signing in with Apple or Google, storing photos, a page to manage prices (the owner's page is only for names), showing the branch in the app, scraping, several photos of one long receipt, reading without internet, and the iPhone app. The iPhone app can use the same server later. Its codes then need to be replaced by something like Apple's App Attest, and the server moves from the Mac Mini to a real host.
