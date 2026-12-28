# Open an earlier receipt

The fifth item on the roadmap. After "Done", a shopper could never see again which items were cheaper, or where. Now they tap the receipt in the coin jar and its result opens.

The approved screen is `mockups/9-opened-receipt.png`. Play with it in `mockups/play/8-coin-jar.html`.

## Behaviour

- **Tapping a receipt:** it opens at once. No coin moves and the top does not change first. The page is there within a tenth of a second and the receipt unrolls in under a third, and it can be used meanwhile.
- **What opens:** a page of its own, with the yellow receipt hanging from one red peg on the line. It unrolls from the peg. The list looks and is ordered like the items screen, with "All together" at the end.
- **At the top:** a plain back arrow, and the shop and day beside it, such as "Giant, 17 Dec". There is no button at the bottom.
- **Going back:** the arrow and the phone's own back both close it. The coin jar is as it was, with the line at the same place and the total at the top.
- **A half-hidden receipt:** the line moves so that it is whole, without a slide, and it is there on the way back.
- **It keeps its result:** an opened receipt shows what the shopper saw the day it was first sent. Taking a shop off the map, bringing one back or sending the same receipt again does not change it. An item answered "No" stays out, and an old price still shows its day.
- **A long receipt:** the items scroll inside the yellow receipt and "All together" stays in view, as on the items screen.
- **The whole receipt:** the same down arrow as on the list after a photo. It starts closed each time a receipt opens.
- **Liking an item:** works as on the list after a photo, see [items-i-like.md](items-i-like.md). It is the one thing that can change on an opened receipt.
- **The happy receipt opens too:** wherever it stands, after a photo and from the coin jar, under "No other prices yet" and under "... was your best pick". See `32-receipt-closed.png`, `29-receipt-open.png` and `30-receipt-open-long.png`, and play with `29-receipt-open.html`.
  - Closed, it has a dotted line with the same down arrow under its face, and the pink lines below it. A tap anywhere on the receipt opens it, and another tap folds it.
  - Opening, it gets wider and its arms go behind it. The face fades out, the dotted line moves up into its place, and the pink lines turn into the items. The feet, "You paid" and the button stay where they are.
  - Each item has its name and what was paid, with no picture. Real items are written as printed, the samples with their full name. More than one is "2 × ...". Nothing here can be liked.
  - A few items spread out, so that the opened receipt is never lower than the closed one. With many it grows upwards over the headline, which fades out, and then the items scroll, with half of one at the edge.
  - It starts closed each time. With reduced motion it changes at once.
- **Nothing was cheaper:** it opens too, with the happy receipt and "FairPrice was your best pick" as in `10-best-pick.png`, the shop and day at the top, no coin tag and no button. There is no approved picture of the two together. Add it to `docs/for-owner.md`.
- **The dashed "+?" outline** for a new shopper still opens the camera.
- **Receipts kept by the version before this one** have no saved result. Work it out once, with the shops that are compared then, and keep it. Nobody loses coins or receipts.

Not part of this: anything new on the opening screen, ticking items off, comparing again with today's prices.

## Sample data

The eight receipts on the line at the start need a result. Their coins stay the same.

| Receipt | Coins | Items that cost less, in order | Saving | All together |
|---|---|---|---|---|
| FairPrice, 22 Dec | 28 | Rice 14.90 → 14.10 Sheng Siong, Kopi 7.80 → 7.50 Sheng Siong, Milk 6.95 → 6.70 Sheng Siong, Eggs 8.90 → 8.35 U Stars | 1.90 | 60.75 → 58.85 |
| Giant, 17 Dec | 19 | Rice 15.00 → 14.10 Sheng Siong, Milk 7.05 → 6.70 Sheng Siong, Kopi 7.80 → 7.50 Sheng Siong | 1.55 | 57.25 → 55.70 |
| Sheng Siong, 12 Dec | 23 | Eggs 8.90 → 8.50 Giant, Kitchen towel 6.90 → 6.70 Giant | 0.60 | 56.80 → 56.20 |
| FairPrice, 6 Dec | 11 | Milk 6.95 → 6.70 Sheng Siong, Eggs 8.90 → 8.50 Giant | 0.65 | 27.55 → 26.90 |
| Cold Storage, 29 Nov | 8 | Rice 15.10 → 14.10 Sheng Siong, Milk 7.30 → 6.70 Sheng Siong, Eggs 9.30 → 8.50 Giant | 2.40 | 36.50 → 34.10 |
| Sheng Siong, 22 Nov | 14 | Eggs 8.90 → 8.50 Giant | 0.40 | 31.65 → 31.25 |
| Giant, 15 Nov | 6 | Milk 7.05 → 6.70 Sheng Siong | 0.35 | 16.05 → 15.70 |
| FairPrice, 8 Nov | 11 | Kopi 7.80 → 7.50 Sheng Siong, Kitchen towel 6.90 → 6.70 Giant | 0.50 | 25.20 → 24.70 |

U Stars had the eggs on offer that day, so they are not among its prices in `src/data.ts`.

These numbers are invented. Never present them as real prices.

## The rest of each receipt

What the arrow shows, in this order, with the price that was paid. On that day nothing cheaper was known. With the items above they make the number of items and new prices that give the coins.

| Receipt | Items | New prices | The rest |
|---|---|---|---|
| FairPrice, 22 Dec | 10 | 6 | Bread 2.95, Bananas 2.30, Tofu 1.25, Apples 3.95, Toilet rolls 6.95, Yogurt 4.80 |
| Giant, 17 Dec | 7 | 4 | Eggs 8.50, Kitchen towel 6.70, Detergent 9.90, Bananas 2.30 |
| Sheng Siong, 12 Dec | 8 | 5 | Rice 14.10, Milk 6.70, Cooking oil 8.20, Chicken 7.50, Noodles 2.85, Carrots 1.65 |
| FairPrice, 6 Dec | 5 | 2 | Bread 2.95, Apples 3.95, Yogurt 4.80 |
| Cold Storage, 29 Nov | 5 | 1 | Bread 3.30, Tofu 1.50 |
| Sheng Siong, 22 Nov | 5 | 3 | Kopi 7.50, Milk 6.70, Cheese 5.60, Bread 2.95 |
| Giant, 15 Nov | 3 | 1 | Kitchen towel 6.70, Bananas 2.30 |
| FairPrice, 8 Nov | 5 | 2 | Bananas 2.30, Tofu 1.25, Toilet rolls 6.95 |
