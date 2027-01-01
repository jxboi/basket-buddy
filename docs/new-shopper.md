# A new shopper

The fourth item on the roadmap. The app before the first receipt: nothing in the jar and no receipts in My receipts, the dog as the animal and nobody signed in. It still gives before it asks.

## Behaviour

- **Opening:** the same as for everyone: what the app does, and tips after a poke. The little jar is empty and says 0. Nothing asks for a name, a photo or a choice of shops.
- **Coin jar:** "0 coins", an empty jar that smiles, and the six animals and four games on the line. The dog is in use.
- **Profile:** a map with no shops yet: the path, the plus button, and one dashed outline of a shop with "+?" where the first will stand. Tap it to open the camera. There is no approved picture of this. Add it to `docs/for-owner.md`.
- **Likes and Receipts:** Receipts shows "No receipts yet". Likes opens "Items I like" with nothing on the list yet, see [items-i-like.md](items-i-like.md). "Rename a shop" and "Remove a shop" are not in the menu.
- **The first receipt:** works like any other, and after its "Done" the sign-in page shows once, see [account-and-animals.md](account-and-animals.md). Its coins are the first in the jar, and the receipt appears in My receipts.
- **Trying it:** "Start as a new shopper" in the test control. It is kept after a reload. "Start over" brings back Mei with 120 coins.

## Why every shop is compared

The app cannot know yet where a new shopper goes. Leaving a shop out would be guessing, and the first receipt would get a smaller answer than it could. The sample receipts save the same as for Mei: $1.95, $0.25, $4.70, $3.95, $1.15, and $1.30 or $1.80.
