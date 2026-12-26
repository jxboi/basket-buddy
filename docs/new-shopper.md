# A new shopper

The fourth item on the roadmap. The app before the first receipt: nothing in the jar, nothing on the line and no name to greet. It still gives before it asks.

## Behaviour

- **Opening:** the same tip as for everyone, at once. The little jar is empty and says 0. Nothing asks for a name, a photo or a choice of shops.
- **Coin jar:** "0 coins", an empty jar that smiles, and a line with bare pegs. A dashed outline of a receipt with "+?" hangs where the first one will go. Tap it to open the camera.
- **Bare pegs:** the line always has a peg for every place in view, so pegs stay bare until enough receipts hang there.
- **Profile:** "Hi there!" in place of a name, and a map with no shops yet: the path, the plus button, and one dashed outline of a shop with "+?" where the first will stand. Tap it to open the camera, as on the empty line. There is no approved picture of this. Add it to `docs/for-owner.md`.
- **The first receipt:** works like any other. Its coins are the first in the jar, and it takes the place of the dashed outline.
- **Trying it:** "Start as a new shopper" in the test control. It is kept after a reload. "Start over" brings back Mei with 120 coins.
- **Not decided here:** where a real shopper would give a name. See [for-owner.md](for-owner.md).

## Why every shop is compared

The app cannot know yet where a new shopper goes. Leaving a shop out would be guessing, and the first receipt would get a smaller answer than it could. The sample receipts save the same as for Mei: $6.40, $0.25, $10.20, $11.40, $3.30, and $3.10 or $4.35. There are no "New to you" tags until there are receipts from two shops.
