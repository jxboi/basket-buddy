# Open an earlier receipt

The fifth item on the roadmap. After "Done", a shopper could never see again which items were cheaper, or where. Now they tap the receipt in the coin jar and its result opens.

The approved screen is `mockups/9-opened-receipt.png`. Play with it in `mockups/play/8-coin-jar.html`.

## Behaviour

- **Tapping a receipt:** its coins leap and the top shows how many, as before. About a second later the receipt opens. With reduced motion it opens at once.
- **What opens:** a page of its own, with the yellow receipt hanging from one red peg on the line. It unrolls from the peg. The list looks and is ordered like the items screen, with "All together" at the end.
- **At the top:** a plain back arrow, and the shop and day beside it, such as "Giant, 17 Dec". There is no button at the bottom.
- **Going back:** the arrow and the phone's own back both close it. The coin jar is as it was, with the line at the same place and the total at the top.
- **A tap during the leap:** tapping another receipt before the first one opens means only the last one opens. Leaving the coin jar in that second opens nothing.
- **It keeps its result:** an opened receipt shows what the shopper saw the day it was first sent. Taking a shop off the map, bringing one back or sending the same receipt again does not change it. An item answered "No" stays out, and an old price still shows its day. Only the "New to you" tag follows today: it goes once there is a receipt from that shop.
- **A long receipt:** the items scroll inside the yellow receipt and "All together" stays in view, as on the items screen.
- **Nothing was cheaper:** it opens too, with the happy receipt and "FairPrice was your best pick" as in `10-best-pick.png`, the shop and day at the top, no coin tag and no button. There is no approved picture of the two together. Add it to `docs/for-owner.md`.
- **The dashed "+?" outline** for a new shopper still opens the camera.
- **Receipts kept by the version before this one** have no saved result. Work it out once, with the shops that are compared then, and keep it. Nobody loses coins or receipts.

Not part of this: anything new on the opening screen, ticking items off, comparing again with today's prices.

## Sample data

The eight receipts on the line at the start need a result. Their coins stay the same.

| Receipt | Coins | Items that cost less, in order | Saving | All together |
|---|---|---|---|---|
| FairPrice, 22 Dec | 28 | Rice 14.90 → 14.10 Sheng Siong, Kopi 7.80 → 7.50 Sheng Siong, Milk 6.95 → 6.70 Sheng Siong, Eggs 8.90 → 8.35 U Stars, "New to you" | 1.90 | 62.40 → 60.50 |
| Giant, 17 Dec | 19 | Rice 15.00 → 14.10 Sheng Siong, Milk 7.05 → 6.70 Sheng Siong, Kopi 7.80 → 7.50 Sheng Siong | 1.55 | 48.20 → 46.65 |
| Sheng Siong, 12 Dec | 23 | Eggs 8.90 → 8.50 Giant, Kitchen towel 6.90 → 6.70 Giant | 0.60 | 39.80 → 39.20 |
| FairPrice, 6 Dec | 11 | Milk 6.95 → 6.70 Sheng Siong, Eggs 8.90 → 8.50 Giant | 0.65 | 24.15 → 23.50 |
| Cold Storage, 29 Nov | 8 | Rice 15.10 → 14.10 Sheng Siong, Milk 7.30 → 6.70 Sheng Siong, Eggs 9.30 → 8.50 Giant | 2.40 | 41.90 → 39.50 |
| Sheng Siong, 22 Nov | 14 | Eggs 8.90 → 8.50 Giant | 0.40 | 31.25 → 30.85 |
| Giant, 15 Nov | 6 | Milk 7.05 → 6.70 Sheng Siong | 0.35 | 18.60 → 18.25 |
| FairPrice, 8 Nov | 11 | Kopi 7.80 → 7.50 Sheng Siong, Kitchen towel 6.90 → 6.70 Giant | 0.50 | 27.70 → 27.20 |

U Stars had the eggs on offer that day, so they are not among its prices in `src/data.ts`.

These numbers are invented. Never present them as real prices.
