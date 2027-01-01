# See everything without the down arrow

Screen 6, "What is cheaper", hid everything that was not cheaper elsewhere behind a small down arrow. Now there is no arrow. It is one yellow list that scrolls: the savings first, the biggest at the top, then a dotted line, then everything else that was bought. "All together" and "Done" stay in view. Try it in `mockups/play/6-items.html`.

Decided by the owner on 31 December 2026, and built the same day. How it behaves is in [first-slice.md](first-slice.md) and [design.md](design.md). This page says why.

## Terms

- **Saving:** how much less one item costs at another shop, such as −$0.80. Avoid: discount, deal.
- **All together:** the line at the bottom that adds up the savings. Avoid: total.
- **The rest:** everything on the receipt that was not cheaper elsewhere. Avoid: other items.

## Why

The owner had to tap the down arrow before everything could be seen, and wondered if there was a better way.

What the owner looks for behind the arrow: whether the app read the receipt correctly, what each item cost, and simply seeing it all.

## Locked decisions

### One list that scrolls, without the arrow

Savings first, then the rest. "All together" and "Done" stay in view at the bottom.

| Option | Easy to grasp | Can be trusted | Brings people back |
|---|---|---|---|
| **One list, savings first** | good | good | good |
| One list in the order of the paper receipt, savings marked | mixed | good | mixed |
| Two tabs, Cheaper and Everything | mixed | good | mixed |
| Only the savings here, the whole receipt under My receipts | mixed | mixed | good |

It is best or tied on every rating. It gives up the short list with only savings: on a long receipt the savings are the top part of a longer list. The order of the paper receipt lost because the savings would be scattered. Tabs still need a tap. Leaving the rest out would hide what the owner wants to check.

This replaces the arrow the owner chose on 27 December. It follows the choice of 29 December that long lists scroll straight away.

### The price paid goes under the name, and the shop stays under the saving

A savings row reads: "SongHe Thai Rice 5kg" with a small "14.90" under it at the left, and "−$0.80" with "at Sheng Siong" under it at the right. Only the price that was paid is shown, never old and new together.

| Option | Easy to grasp | Can be trusted | Brings people back |
|---|---|---|---|
| **Price under the name, shop under the saving** | mixed | good | good |
| Price under the saving, "at Sheng Siong" under the name | good | mixed | good |
| Price under the saving, "cheaper at Sheng Siong" under the name | mixed | good | good |

Its weakest rating is easy to grasp: each savings row gets one more thing to read. In return every row can be checked against the paper receipt, and "−$0.80 at Sheng Siong" still reads as one sentence.

The owner tried the other way round in a drawing, with the price under the saving, and came back to this one. With the shop under the name, it can look like the shop where the item was bought. The owner had dropped it from that spot on 27 December for that reason. Two more options lost in the first round: no price at all, because the row then never says what was paid, and both prices as "14.90 → 14.10", because it is too much to read.

### The biggest saving comes first, whatever the shop

| Option | Easy to grasp | Can be trusted | Brings people back |
|---|---|---|---|
| **Biggest saving first** | good | good | good |
| Grouped by shop, as today | good | good | mixed |

It is best or tied on every rating. People should remember one or two things for next week, and those are now at the top. It gives up seeing at a glance everything that one shop has cheaper. That helps to plan a trip, which is not what this screen is for.

On the sample receipt the order is: Rice 0.80, Eggs 0.40, Kopi 0.30, Milk 0.25, Kitchen towel 0.20.

## Routine choices

- **What the screen is for:** remembering one or two things for next week's shop. Not a verdict on the last shop, and not a plan for a trip.
- **What counts as cheaper:** only the exact same brand and size.
- **Small savings:** every saving is shown, however small.
- **Between the savings and the rest:** a dotted line, without words. The rest keeps its calmer look: thinner letters, smaller rows, the plain price, no minus and no heart. Since 1 January 2027 it has a [smaller heart](like-any-item-design.md).
- **More below:** the last row in view is cut in half, as in the other long lists. Rows get a little taller or lower to make that fit.
- **Saved receipts:** the same list, on a receipt opened from My receipts.

## Proposed by Claude, and agreed by the owner

- **Far shops** stay after all near ones, and out of "All together", as today. The biggest saving comes first within each of the two groups.
- **How far a shop is**, "600 m away" or "Far, 18 km", stays under the shop at the right, as today.
- **An old price** keeps its line in the rest, such as "5.60 at Giant on 3 Nov".
- **Receipts saved before this change** are put in the new order when shown. Their prices and savings do not change.
- **With savings but nothing else to show,** there is no dotted line inside the list.

## Risks

- The small price under the name has no label. Someone could take it for the cheaper price. Watch for it with testers.
- Rows at 320 px wide are tight: a two-line name with the price under it, beside the saving, the shop and perhaps how far it is.
- It was checked in Chrome, not on a real iPhone.
