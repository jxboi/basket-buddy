# Like any item on a receipt

A shopper can like every item on every receipt, not only the ones that cost less at another shop. Items below the dotted line get the same outline heart, smaller. A like belongs to the product, so its heart is red on every receipt that has it. The Likes tab shows one line for each product, with a price and a shop from the newest receipt that has it: the cheaper shop if there is one, otherwise the price that was paid and where.

Decided by the owner on 1 January 2027, in a grill. How it works now is in [items-i-like.md](items-i-like.md).

## Terms

- **Dotted line:** the line on the yellow receipt. Above it are items that cost less at another shop. Below it is everything else that was bought. Avoid: divider.
- **Likes:** the tab under the animal that lists every liked item. Avoid: favourites, watch list.

## Why

The owner asked: "Should I allow any items to be liked?" Today a like only means "this is cheaper at that shop, remember it". From now on it has two uses:

- remember where something is cheaper, as today
- keep the things one buys often in one place, with their usual price

A third use was offered and not chosen: finding out later when a liked item becomes cheaper. The app only learns prices when a receipt is read, so it would often have nothing new to say.

## Locked decisions

### Every item on every receipt can be liked

| Option | User experience | Technical correctness | Risk | Cost |
|---|---|---|---|---|
| **Every item, on every receipt** | good | good | mixed | good |
| Only items with a known price at another shop, cheaper or not | poor | mixed | good | good |
| Only items that are cheaper somewhere else, as today | mixed | good | good | good |

One simple rule: tap anything you want to keep. Its weakest rating is risk, because a name that was read badly can be liked too. One tap undoes that. With the second option nobody could tell why one item has a heart and the next has none. The third leaves a receipt with nothing cheaper without any hearts, even when it is full of things bought every week.

### One like for each product

| Option | User experience | Technical correctness | Risk | Cost |
|---|---|---|---|---|
| **One like for each product, red on every receipt that has it** | good | good | mixed | good |
| One like for each product at each shop, as today | mixed | mixed | good | good |

People buy milk, not "milk at FairPrice". Its weakest rating is risk: one line can show only one shop, so the next decision says which. With the old rule the same milk could be in Likes twice, and the heart would be empty again on a receipt with another cheaper shop. This replaces the rule in `decisions.md` of 2026-12-27, which Claude chose and the owner had not reviewed.

### The newest receipt decides the price

| Option | User experience | Technical correctness | Risk | Cost |
|---|---|---|---|---|
| **The newest receipt with this item: the cheaper shop if there is one, otherwise what was paid** | good | good | mixed | good |
| The lowest price ever seen | mixed | poor | poor | good |
| The price from the day it was liked, as today | mixed | mixed | mixed | good |

Likes stays up to date just by snapping receipts, and a cheaper shop appears there by itself. Its weakest rating is risk: an item not bought for months still shows an old price. The lowest price ever would send people to a deal that ended long ago. A price that never changes goes out of date for everything. This answers the question "Is it right that a liked item keeps the price you liked?", which was in `for-owner.md`: no.

## Routine choices

- **Hearts below the dotted line:** the same outline heart as above it, smaller to fit the smaller picture. Liked, it is the same red heart. Not chosen: a fainter outline, which can look switched off, and no heart until the tap, which nobody would find.
- **A line in Likes** for an item with nothing cheaper looks like all others: "3.20 at FairPrice", the price that was paid and where. Not chosen: the word "paid" in front, and two groups.
- **The order of Likes:** the last one liked on top, as today. A new price does not move a line. Not chosen: A to Z, and cheaper items on top.
- **The age of a price:** Likes never shows a day, however old the price is. Claude recommended showing it after 28 days, and the owner chose not to.

## Proposed by Claude

The owner heard the first, the fifth and the sixth, and said to build it. The others were not named one by one.

- The newest receipt is the one with the latest day on it, not the one snapped last. An old receipt found in a drawer then does not bring back an old price. On the same day, the one snapped last counts.
- A cheaper price that is too old to count stays out of Likes, as it stays out of the savings. The line then shows what was paid.
- A cheaper shop that is far counts as the cheaper shop, as it can be liked today.
- The price is for one, also when more were bought, as today.
- When a receipt is deleted, the like stays. Its line follows the newest receipt that is left, and with none left it keeps the last price it had.
- An item on a receipt from abroad can be liked. Its price shows the currency of that receipt, so that it never looks like Singapore dollars.
- Two likes of the same product from before this change become one line, in the place of the newer one. No like is lost.
- On a receipt where nothing is cheaper, every row gets the heart, because the rule is every item on every receipt.
- A screen reader hears the item, the price that was paid and whether it is liked. Every row can be used with the keyboard.

## Verified facts

Read in the code on `main` at ea87eaa, before this was built.

- `same` in `src/store.ts` compares the product and the shop. It decides what one like is, also when a visitor's likes join an account on signing in, so the merge there changes with it.
- A `Like` keeps its own `shop` and `price` and no currency. Nothing updates them later.
- `ResultList` gets only the `result`. The shop where the items were bought is on the saved receipt (`Earned.shop`), so it has to be passed in to like an item from below the line.
- When nothing is cheaper, the rows show the printed words instead of the product's name. The like must still use the product itself, or the same item would not match on another receipt.
- An item with an unclear name is kept under its printed words, so it matches only receipts with the same words.
- Every saved receipt keeps the result of its day, so the newest price can be worked out on the phone. The server needs no change.
- The Likes tab already shows a price and "at" a shop, never a saving.
- Checks in `features.json` that say the opposite today and need changing: "Bread, Bananas and Tofu have ... no heart, and tapping them does nothing", "each item with a saving has ... a heart", and the one where the eggs at U Stars stay as they were after liking the eggs at Giant.
- `design.md` ("no minus and no heart"), `items-i-like.md`, `decisions.md`, `for-owner.md` and the mock-ups of the receipt need the same change.

## Risks

- **An old price without a warning.** An item not bought for months shows its old price and no day. Somebody could make a trip for it. Chosen knowingly by the owner; adding the day later is a small change.
- **The calm part gets busier.** A long receipt now has a heart on every row. Look at it at 390×844 and 320×568 before it goes live.
- **Likes by accident.** The whole row can be tapped, so scrolling must never like an item, as today.
- **The same product under two names** is two likes, when the app read its name differently on two receipts.

## Deferred

- A to Z or a search in Likes, if the list gets really long.

## Open threads

None.
