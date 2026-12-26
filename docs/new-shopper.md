# A new shopper

The fourth item on the roadmap. The app before the first receipt: nothing in the jar, nothing on the line and no name to greet. It still gives before it asks.

## Behaviour

- **Opening:** the same tip as for everyone, at once. The little jar is empty and says 0. Nothing asks for a name, a photo or a choice of shops.
- **Coin jar:** "0 coins", an empty jar that smiles, and a line with bare pegs. A dashed outline of a receipt with "+?" hangs where the first one will go. Tap it to open the camera.
- **Bare pegs:** the line always has a peg for every place in view, so pegs stay bare until enough receipts hang there.
- **Profile:** "Hi there!" in place of a name. All five shops are awake, and the dog waits at the start of the path. The shopper puts a shop they never go to asleep.
- **The first receipt:** works like any other. Its coins are the first in the jar, and it takes the place of the dashed outline.
- **Trying it:** "Start as a new shopper" in the test control. It is kept after a reload. "Start over" brings back Mei with 120 coins.
- **Not decided here:** where a real shopper would give a name. See [for-owner.md](for-owner.md).

## Why every shop starts awake

The app cannot know yet where a new shopper goes. With every shop asleep the first receipt would hear "Nothing cheaper nearby", which is not true. With only some awake the app would be guessing. The five sample receipts save the same as with Mei's three shops: $6.40, $0.25, $9.70, $11.40, and $3.10 or $4.35.
