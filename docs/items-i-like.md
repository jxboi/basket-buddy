# Items I like

The seventh item on the roadmap. A shopper who went to Sheng Siong and saw that the milk really is 25 cents less wants to remember it. A tap on the item keeps it. The owner chose it on 2026-12-27. On 2027-01-01 the owner chose that every item can be liked, also to keep what one buys often in one place. Why it works like this is in [like-any-item-design.md](like-any-item-design.md).

The approved screens are `mockups/6-items.png`, `17-liked.png`, `18-items-i-like.png` and `7-profile.png`. Play with them in `mockups/play/6-items.html` and `7-profile.html`. The mock-ups do not share likes, and the profile there always starts with five. The app does share them.

## Liking

- **The heart:** every item on every receipt has a small outline of a heart on the corner of its picture. Under the dotted line, and when nothing is cheaper, it is a bit smaller, like the picture. It takes no room from the name or the saving. No words explain it.
- **Tap anywhere on the item:** the heart turns red with a white edge, pops once and is a bit bigger. The same tap takes it back.
- **Where:** on the list after a photo, on the list of a receipt that was already sent, and on a receipt opened from the coin jar. That last one matters most, because people know that a price is good after they went there.
- **Which items:** all of them, also on a receipt from abroad.
- **What is kept:** the exact product. One product is one like, so its heart is red on every receipt that has it, whatever the shop. An item the app does not know is kept under the words on the receipt.

## Finding them again

- **On the profile:** the yellow Likes tab opens "Items I like". See [the profile tabs](open-a-receipt.md#my-receipts). The phone’s back leads to Receipts, the first tab. The back arrow leaves the profile.
- **The list:** the newest like first. Each item has its picture, its name, a price and "at Sheng Siong" under it. No hearts here: everything on it is liked. A long list scrolls, and all three tabs stay in view.
- **The price and the shop** come from the newest receipt with this item: the cheaper shop if there is one, otherwise what was paid and where. It is the price of one.
  - The newest is the one with the latest day on it. On the same day, the one that was snapped last counts.
  - It moves with every new receipt, and no line changes its place. No day is shown, however old the price is.
  - When that receipt is deleted, the next newest counts. With none left, the line keeps the last price it had.
  - A receipt from abroad is not saved. An item liked there keeps its price with the currency, "RM 4.50", until a saved receipt has it.
  - When a receipt does not say its shop, there is only the price.
- **Tap an item** to take the like back. It fades and stays in place, so a second tap brings it back. It is gone the next time the list opens.
- **Nothing liked yet:** one large outline of a heart in the middle of the yellow sheet, with no words, and a spoken label. There is no approved picture of this. Add it to `docs/for-owner.md`.
- **The plus button** belongs to the map and is not there while the items show.

Likes are kept on the device. "Start over" and "Start as a new shopper" clear them, and nobody starts with any. Taking a shop off the map does not remove a like, because the shopper chose it.

## Not part of this

Liking a shop, ticking items off as a shopping list, sorting or grouping by shop, and a message when a price changes.
