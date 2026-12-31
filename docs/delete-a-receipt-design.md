# Delete a saved receipt

A shopper can delete one saved receipt. They open it, tap a small bin at the top right, and confirm on a sheet. The receipt is gone from My receipts and from its shop. The coins and the likes stay. Snapping the same receipt again reads it afresh and saves it, but earns no coins twice. When it was the only receipt from a shop, that shop leaves the map. See `mockups/43-delete-receipt.png`, and try it in `mockups/play/7-profile.html`, under Receipts.

Decided by the owner on 31 December 2026, and built the same day. How it behaves is in [open-a-receipt.md](open-a-receipt.md), [same-receipt-twice.md](same-receipt-twice.md) and [shops-i-visited.md](shops-i-visited.md). This page says why.

## Terms

- **Saved receipt:** a receipt under My receipts, also shown at its shop on the map. Avoid: old receipt.
- **Delete:** take one saved receipt away for good. Avoid: remove. "Remove a shop" only takes a shop off the map, and it can be brought back.

## Why

The owner asked whether a receipt can be deleted. Until then the only way was "Delete account", which also takes every other receipt, the coins and the likes.

The owner deletes a receipt because the app read it wrong, or because it was only a test or somebody else's. Hiding receipts from others and tidying a long list were offered as reasons and not chosen.

## Locked decisions

### Deleting starts on the opened receipt

A small bin at the top right, level with the back arrow. It is there however the receipt was opened: from My receipts, from the page of a shop, or straight from the map.

| Option | Easy to use | Safe from mistakes | Fits the app |
|---|---|---|---|
| **A bin at the top right of the opened receipt** | good | good | mixed |
| Swipe the row to the left in My receipts | mixed | mixed | mixed |
| "Delete receipts" in a menu, then a minus on each one | mixed | mixed | good |

The shopper sees the whole receipt before deleting it. Its weakest rating is how it fits the app: these pages are kept plain, and this adds one icon. A swipe is quick but hidden, and who cannot swipe needs another way. The minuses are best for deleting many at once, which is not what this is for.

### The coins stay

What the receipt earned stays in the jar.

| Option | Easy to use | Safe from mistakes | Fits the app |
|---|---|---|---|
| **The coins stay in the jar** | good | good | good |
| The coins go too, but the jar never drops below zero | mixed | mixed | mixed |

Deleting then never costs anything, and an animal that was paid for is never at risk. What it gives up: a test receipt keeps the coins it earned. Taking the coins away lost because they may already be spent.

### The app asks first

A sheet from the bottom, like the one for "Delete account": "Delete this receipt?", "You keep your coins", "Keep it" as the main button and "Delete" under it.

| Option | Easy to use | Safe from mistakes | Fits the app |
|---|---|---|---|
| **A sheet that asks first** | mixed | good | good |
| It goes at once, with "Undo" for a few seconds | good | mixed | mixed |

A deleted receipt cannot be brought back. The sheet costs one more tap, which is its weakest rating. In return it says that the coins stay. "Undo" lost because it is easy to miss before it disappears.

### The same receipt again is saved, but earns nothing

It is read afresh, shows its result and is saved again. It earns no coins, so there is no jar and no "+23", as for any repeat.

| Option | Easy to use | Safe from mistakes | Fits the app |
|---|---|---|---|
| **Read afresh and saved, no coins twice** | good | good | good |
| It counts as new and earns again | good | mixed | mixed |
| It shows its result, but is not saved | mixed | good | mixed |

A shopper can put a wrong reading right with a better photo, and a receipt still earns only once. The price of it: the phone keeps a small note that this receipt has earned its coins. Earning again lost because deleting and snapping would then give endless coins. Not saving it lost because the better reading would be gone too.

### A shop leaves the map with its only receipt

It comes back by itself with the next receipt from there.

| Option | Easy to use | Safe from mistakes | Fits the app |
|---|---|---|---|
| **The shop leaves the map too** | good | mixed | good |
| The shop stays, and tapping it says "No receipts yet" | mixed | good | mixed |

The map is a record of shops visited, and a wrong or test receipt can put a shop there where the shopper has never been. The weakest rating: a shop can disappear without the shopper expecting it. The shop is still suggested when it is cheaper, like any shop never visited. Leaving it there lost because it keeps the mistake on the map.

## Routine choices

- **Likes:** the items liked on the receipt stay in Likes. The shopper chose each one, and its heart takes it off.

## Proposed by Claude, not asked in the grill

- **After "Delete"** the shopper is back where the receipt was opened: My receipts, the page of the shop, or the map. No message.
- **One of two receipts deleted from a shop's page:** the shopper stays on that page with the one that is left. After the last one it is the map.
- **A shop the shopper took off the map** whose only receipt is deleted counts as never visited, so it is suggested again. Otherwise it would never be suggested and would be missing from "More shops", with no way to bring it back. The owner agreed to this one.
- **The bin is plum,** like the back arrow. Dark red is only for "Delete account" and "Delete". A screen reader hears "Delete receipt". It is at least 44 px to tap.
- **The phone's own back** closes the sheet, as with the other sheets.
- **"Delete account"** also clears the count of coins and the notes about deleted receipts.
- **"Uploaded 28 Dec" and "Purchase date unknown"** stand on two lines under the shop, because the bin leaves no room for both on one.
- **An unclear item** is asked about again when a deleted receipt is snapped again, because it is read afresh.

## Risks

- A test or wrong receipt keeps its coins. That is the price of never taking coins away.
- Prices a receipt added to the shared price list stay, because the list does not record which receipt they came from, see [backend.md](backend.md). A wrong price has to be corrected in the list itself.
- It was tested in Chrome at phone sizes, not on an iPhone.
