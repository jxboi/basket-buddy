# Shops I visited

The profile map is a record of the shops a shopper has been to, and it decides which shops the app suggests. It replaces the map with sleeping shops and the walking dog. The owner chose it on 2026-12-26.

The approved screens are `mockups/7-profile.png`, `11-new-shop.png`, `12-menu.png`, `13-more-shops.png` and `9-opened-receipt.png`. Play with them in `mockups/play/7-profile.html`, `11-new-shop.html` and `8-coin-jar.html`. The mock-up of "More shops" shows more shops than the app has, to try a long list.

## Which shops are suggested

| Shop | On the map | Suggested | How it looks in a result |
|---|---|---|---|
| Visited, on the map | yes | yes | its name |
| Visited, but there was no room on the map | in "More shops" | yes | its name |
| Never visited | no | yes | its name, with the tag "New to you" |
| Taken off by the shopper | in "More shops" | never | not there |

- **Visited** means that a receipt from that shop has earned its coins.
- **Never suggested** covers everything new: the savings, the items, the opening tips and the shops on the loading screen. A shopper takes a shop off because it is too far to go to, so a cheaper price there is no use.
- **The total counts every item in the list**, also at a shop with the tag. "All together" is always the sum of what is listed.
- **The tag says one thing:** there is no receipt from that shop yet. It says nothing about how far away the shop is, because the app does not know. It goes as soon as the shopper has a receipt from there, also on earlier receipts.
- **No tags until there are receipts from two shops.** Before that the app hardly knows where somebody goes, and every line would have one.
- **The shop on the receipt** is never listed as cheaper, as before.
- **An earlier receipt keeps its result.** Taking a shop off later does not change it.

## The map

- **One row at the top:** the back arrow, the dog, "Hi, Mei!" and, at the right, the coin tag from the opening screen. The map starts right under it and gets the rest of the screen, and the shops are spread over its whole height. The coin tag keeps its place and size. A name that does not fit gets smaller, and then ends in "…", but never runs into the tag. On a narrow phone the dog and the tag are smaller.
- **Words:** "Shops I visited". No sleeping shops, no shutters and no dog on the map. The dog is the profile picture and stands still.
- **A new shop appears by itself** after its first receipt. It pops up on the map the next time the profile opens.
- **Tap a shop** to take it off the map. It shrinks into the plus button, and the path closes up.
- **Drag a shop** to move it, as before. A drag never takes it off, and it never covers another shop.
- **Five shops at most.** When a sixth comes in, the shop with the fewest receipts makes room. If two have as few, the one with the older last receipt goes. The shop that just came in stays.
- **A shop the shopper took off stays off**, also when a new receipt comes from it. Only the shopper brings it back.
- **With no shop on the map** there is the path and the plus button.

## The plus button

- A round glass button at the bottom right. Tap it: the plus turns into a cross and a small glass menu opens above it. The cross, a tap outside the menu, Escape and the phone's own back close it.
- **"Snap a receipt"** opens the camera. The cross there comes back to the profile.
- **"More shops"** opens a sheet with every visited shop that is not on the map. Tap one to put it back where it was, or in the nearest free place, and the sheet closes. It is then suggested again. The option is not there when no shop is off the map.
- The menu is for things to do or add, six at most. Settings and help belong somewhere else.

## Tips and the loading screen

- A tip that names a shop the shopper took off is skipped. When none of the three is left, it is "Apples are $3.95 today" with "At FairPrice". With FairPrice off as well, the basket says "Got a receipt?" with "I'll look for a better price".
- The loading screen shows only shops that are being compared.

## Sample data

- **A sixth shop, U Stars, #5FC4C0.** It is listed last. Its prices: Soy sauce 2.90, Noodles 3.80, Kopi 8.50, Bread 3.40. Only the soy sauce is the cheapest anywhere.
- **A sixth sample receipt, from U Stars:** Soy sauce and Noodles with new prices, Kopi and Bread. 10 coins, paid 18.60, could pay 15.30, saving 3.30: Bread −0.45 at FairPrice, Kopi −1.90 and Noodles −0.95 at Sheng Siong.
- **Mei at the start:** FairPrice, Sheng Siong, Giant and Cold Storage are on the map, because she has receipts from them. Don Don Donki and U Stars are new to her. Nothing is taken off.
- **A new shopper:** no shop on the map, and every shop is compared.
- **Giant's sample receipt** now saves 10.20 and could cost 98.25, with Soy sauce −0.50 at U Stars as the 13th item, with the tag.

| Taken off | FairPrice receipt says |
|---|---|
| nothing | $6.40 less, could pay $45.55 |
| Giant | $4.20 less, could pay $47.75 |
| Sheng Siong | $2.20 less, could pay $49.75 |
| Sheng Siong and Giant | "FairPrice was your best pick" |

These numbers are invented. Never present them as real prices.

## Kept from the version before

Coins, receipts and the places of shops stay. A shop that was asleep counts as taken off if there is a receipt from it, and as never visited if not.
