# Items I like

The seventh item on the roadmap. A shopper who went to Sheng Siong and saw that the milk really is 25 cents less wants to remember it. A tap on the item keeps it. The owner chose it on 2026-12-27.

The approved screens are `mockups/6-items.png`, `17-liked.png`, `18-items-i-like.png` and `7-profile.png`. Play with them in `mockups/play/6-items.html`, `8-coin-jar.html` and `7-profile.html`. The mock-ups do not share likes, and the profile there always starts with five. The app does share them.

## Liking

- **The heart:** every item that costs less elsewhere has a small outline of a heart on the corner of its picture. It takes no room from the name or the saving. No words explain it.
- **Tap anywhere on the item:** the heart turns red with a white edge, pops once and is a bit bigger. The same tap takes it back.
- **Where:** on the list after a photo, on the list of a receipt that was already sent, and on a receipt opened from the coin jar. That last one matters most, because people know that a price is good after they went there.
- **Which items:** only the ones with a saving. The rest of the receipt, behind the arrow, has no heart, because no better shop is known for it.
- **What is kept:** the exact product at that shop. The same product at the same shop is one like, so its heart is red on every receipt that lists it there. The same product at another shop is another like.

## Finding them again

- **On the profile:** "Items I like" is a yellow sheet that lies behind the map, with its title in view above it. The profile always opens on the map.
- **Tap that title:** the map slides down until only "Shops I visited" shows at the bottom, in about 0.4 seconds. Tap that, and the map comes back up. The phone's own back also brings the map up first, and the back arrow leaves the profile. With reduced motion nothing slides.
- **The list:** the newest like first. Each item has its picture, its name, the price at that shop and "at Sheng Siong" under it. No hearts here: everything on it is liked. A long list scrolls, and "Shops I visited" stays in view.
- **The price** is the one the shopper liked, from that receipt. Whether it should follow newer prices is in [for-owner.md](for-owner.md).
- **Tap an item** to take the like back. It fades and stays in place, so a second tap brings it back. It is gone the next time the list opens.
- **Nothing liked yet:** one large outline of a heart in the middle of the yellow sheet, with no words, and a spoken label. There is no approved picture of this. Add it to `docs/for-owner.md`.
- **The plus button** belongs to the map and is not there while the items show.

Likes are kept on the device. "Start over" and "Start as a new shopper" clear them, and nobody starts with any. Taking a shop off the map does not remove a like, because the shopper chose it.

## Not part of this

Liking a shop, ticking items off as a shopping list, sorting or grouping by shop, and a message when a price changes.
