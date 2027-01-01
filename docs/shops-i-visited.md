# Shops I visited

The profile map is a record of the shops a shopper has been to, and it decides which shops the app suggests. It replaces the map with sleeping shops and the walking dog. The owner chose it on 2026-12-26.

The approved screens are `mockups/7-profile.png`, `11-new-shop.png`, `12-menu.png`, `13-more-shops.png`, `19-remove-shop.png`, `44-rename-shop.png`, `45-new-name.png` and `9-opened-receipt.png`. Play with them in `mockups/play/7-profile.html` and `11-new-shop.html`. The mock-up of "More shops" shows more shops than the app has, to try a long list.

## Which shops are suggested

| Shop | On the map | Suggested | How it looks in a result |
|---|---|---|---|
| Visited, on the map | yes | yes | its name |
| Visited, but there was no room on the map | in "More shops" | yes | its name |
| Never visited | no | yes | its name, like any other |
| Taken off by the shopper | in "More shops" | never | not there |

- **Visited** means that a receipt from that shop is saved. When the shopper deletes the only one, the shop leaves the map and "More shops", and counts as never visited, also when they had taken it off. So it can be suggested. It comes back by itself with the next receipt from there.
- **Never suggested** covers everything new: the savings, the items, the opening tips and the shops on the loading screen. A shopper takes a shop off because it is too far to go to, so a cheaper price there is no use.
- **The total counts every saving in the list,** also at a shop the shopper has never been to. "All together" is always their sum.
- **Nothing marks a shop the shopper has never been to.** Somebody who has not been there knows it.
- **The shop on the receipt** is never listed as cheaper, as before.
- **An earlier receipt keeps its result.** Taking a shop off later does not change it.

## The map

- **One row at the top:** the back arrow and the shopper's animal at the left, see [account-and-animals.md](account-and-animals.md), and at the right the coin tag from the opening screen. Under it are the [profile tabs](open-a-receipt.md#my-receipts). The map starts right under them and gets the rest of the screen, and the shops are spread over its whole height. On a small phone the shops may be smaller, so that five still fit. The coin tag keeps its place and size.
- **Words:** "Shops I visited". No sleeping shops, no shutters, no bushes and no dog on the map. The animal in the row above it opens a small menu.
- **A new shop appears by itself** after its first receipt. It pops up the next time the shopper opens the Shops tab.
- **Tap a shop:** its receipts open, see "The receipts of one shop" below. It does not hop first, and nobody waits.
- **Remove a shop:** the option in the plus menu. Each shop gets a red circle with a white minus on its top left corner, as on an iPhone. All shops shake twice, each minus together with its shop, and then stand still. Tap a minus: that shop shrinks into the plus button, and the path closes up. The plus button says "Done" meanwhile, so several shops can go at once. "Done", Escape and the phone's own back end it, and it ends by itself when the last shop is gone. Tapping the shop itself removes nothing, and shops can still be dragged.
- **Rename a shop:** see [below](#rename-a-shop).
- **Drag a shop** to move it, as before. A drag never takes it off, and it never covers another shop.
- **Five shops at most.** When a sixth comes in, the shop with the fewest receipts makes room. If two have as few, the one with the older last receipt goes. The shop that just came in stays.
- **A shop the shopper took off stays off**, also when a new receipt comes from it. Only the shopper brings it back.
- **With no shop on the map** there is the path and the plus button.

## The receipts of one shop

See `37-shop-receipts.png`, and play with `37-shop-receipts.html`.

- **What it shows:** the name of the shop at the top with the back arrow, every receipt from it on a line, three in a row, and the shop itself standing below. Each paper has its day and what was paid. The newest comes first.
- **Tap a receipt:** it opens as from My receipts, see [open-a-receipt.md](open-a-receipt.md). Going back leads to this page, at the same place, and then to the map.
- **Only one receipt:** this page is skipped. The receipt opens at once, and going back leads to the map. Only when the others were just deleted on this page does it stay, with the one that is left.
- **More than six:** the lines scroll under the title. The shop stays where it is, and half a paper shows that there is more.
- **A cut-off receipt** shows the count and sum of its visible items, with “End cut off”.
- **Dragging a shop** and the minuses work as before. Neither ever opens this page.
- It has no totals, no coins and no button. What was earned is in the coin jar.

**Long names of shops,** on the map and at the top of this page: a part in brackets at the end is left out, and a long name takes two lines. Only what still does not fit is shortened. "RACING WORLD (SINGAPORE)" is "RACING WORLD". Brackets that the shopper typed stay.

## Rename a shop

See `44-rename-shop.png` and `45-new-name.png`, and [why it is like this](rename-a-shop-design.md).

- **How:** "Rename a shop" in the plus menu gives every shop on the map a small plum pencil. Tap a shop, type the name on the sheet and tap "Save". The pencils stay until "Done", so several shops can be renamed. They do not shake, and shops can still be dragged.
- **The sheet:** "Rename this shop". The name is selected when it opens, so typing replaces it. The arrow, a tap outside, Escape and the phone's own back close it without a change. The field and "Save" stay above the keyboard.
- **The new name shows everywhere in the app:** on the map, on its page, in My receipts, on receipts, in likes, in prices, in tips and on the loading screen. A shop keeps its drawing and colour. Only the paper in the sample camera keeps what is printed on it.
- **The app still recognises the shop by the name on the receipt.** So the next receipt from there joins it, and the same receipt never earns coins twice.
- **Back to the old name:** once a name was changed, "On the receipt: Giant" stands under the field. A tap puts that name in the field, and "Save" keeps it.
- **Not allowed:** an empty name, one with more than 40 letters, and one that another shop has. Then it says "You already have a shop with this name". Capitals make no difference, and the six shops with a drawing count too, also when the shopper was never there.
- **How long it lasts:** a shop off the map keeps its name. When its only receipt is deleted, the name goes too. The names stay on the phone and are never sent. Signing out and in keeps them, and "Delete account" clears them.

## The plus button

- A round glass button at the bottom right. Tap it: the plus turns into a cross and a small glass menu opens above it. The cross, a tap outside the menu, Escape and the phone's own back close it.
- **"Snap a receipt"** opens the camera. The cross there comes back to the profile.
- **"More shops"** opens a sheet with every visited shop that is not on the map. Tap one to put it back where it was, or in the nearest free place, and the sheet closes. It is then suggested again. The option is not there when no shop is off the map.
- **"Rename a shop" and "Remove a shop"** are described above. The options are not there when no shop is on the map.
- The menu is for things to do or add, six at most. The account is in the menu from the animal. Settings and help belong somewhere else.

## Tips and the loading screen

- A tip that names a shop the shopper took off is skipped. When none of the three is left, it is "Apples are $3.95 today" with "Royal Gala 6s at FairPrice". With FairPrice off as well there is no tip, and a poke only makes the receipt jump.
- The loading screen shows only shops that are being compared.

## Sample data

- **A sixth shop, U Stars, #5FC4C0.** It is listed last. Its prices: Soy sauce 3.10, Noodles 3.30, Kopi 8.00, Bread 3.15. Only the soy sauce is the cheapest anywhere.
- **A sixth sample receipt, from U Stars:** Soy sauce and Noodles with new prices, Kopi and Bread. 10 coins, paid 17.55, could pay 16.40, saving 1.15: Kopi −0.50 and Noodles −0.45 at Sheng Siong, Bread −0.20 at FairPrice.
- **Mei at the start:** FairPrice, Sheng Siong, Giant and Cold Storage are on the map, because she has receipts from them. Don Don Donki and U Stars are new to her. Nothing is taken off.
- **A new shopper:** no shop on the map, and every shop is compared.
- **Giant's sample receipt** now saves 4.70 and could cost 103.25, with Soy sauce −0.30 at U Stars as one of 13 items.

| Taken off | FairPrice receipt says |
|---|---|
| nothing | $1.95 less, could pay $50.00 |
| Giant | $1.35 less, could pay $50.60 |
| Sheng Siong | $0.60 less, could pay $51.35 |
| Sheng Siong and Giant | "You got the best price" |

These numbers are invented. Never present them as real prices.

## Kept from the version before

Coins, receipts and the places of shops stay. A shop that was asleep counts as taken off if there is a receipt from it, and as never visited if not.
