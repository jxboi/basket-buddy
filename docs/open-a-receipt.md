# Open an earlier receipt

The fifth item on the roadmap. After "Done", a shopper could never see again which items were cheaper, or where. Now they tap the receipt in the coin jar and its result opens.

The approved screen is `mockups/9-opened-receipt.png`. Play with it in `mockups/play/8-coin-jar.html`.

## My receipts

The owner chose [option B, the compact list](../public/receipt-ideas.html). The profile always opens on Shops. Tapping Receipts opens a blue sheet headed "My receipts". The tabs and title stay still as the papers scroll. Each day gets one white paper with a torn bottom edge.

- All receipts saved on this phone appear, including "Shop?" and shops off the map. A new shopper sees a receipt outline and "No receipts yet".
- Use the purchase day printed on the receipt, including for earlier receipts where the phone kept it. If missing or unreadable, use the local day it was first scanned. A clearer photo replacing a cut-off receipt can fill in a missing day. The same day appears at the shop, in the jar and on the opened receipt. My receipts and the shop show the newest purchase first, with the latest scan first on the same day. The jar keeps the order in which coins were earned. Headings say "Today", "Yesterday" or "22 Dec", with the year added for an earlier year.
- Each row shows the shop, the number bought (including multiples) and the saved amount paid. A partial amount says "At least". A long shop name can wrap onto a second line and a screen reader gets the full name.
- A receipt that uses its upload day has a small blue "Upload date" badge next to the item count, as in [option B](../public/receipt-ideas.html?dates#b). The badge belongs to the row, since receipts under the same heading can get their dates from different places.
- Tap anywhere on a row to open the same receipt as from the jar. Back returns to that row. The profile back arrow leaves the profile.

## Behaviour

- **Tapping a receipt:** it opens at once. No coin moves and the top does not change first. The page is there within a tenth of a second and the receipt unrolls in under a third, and it can be used meanwhile.
- **What opens:** a page of its own, with the yellow receipt hanging from one red peg on the line. It unrolls from the peg. The list looks and is ordered like the items screen, with "All together" at the end.
- **At the top:** a plain back arrow, and the shop and day beside it, such as "Giant, 17 Dec". When using the upload day, the shop name has a small line beneath it, such as "Uploaded 28 Dec · Purchase date unknown". There is no button at the bottom.
- **Going back:** the arrow and the phone's own back both close it. The coin jar is as it was, with the line at the same place and the total at the top.
- **A half-hidden receipt:** the line moves so that it is whole, without a slide, and it is there on the way back.
- **It keeps its result:** an opened receipt shows what the shopper saw the day it was first sent. Taking a shop off the map, bringing one back or sending the same receipt again does not change it. An item answered "No" stays out, and an old price still shows its day.
- **A long receipt:** the items scroll inside the yellow receipt and "All together" stays in view, as on the items screen.
- **When there are savings and other purchases:** the same down arrow as on the list after a photo. It starts closed each time a receipt opens.
- **Liking an item:** works as on the list after a photo, see [items-i-like.md](items-i-like.md). It is the one thing that can change on an opened receipt.
- **When nothing is cheaper, or nothing can be compared,** it is the same yellow list, after a photo and from the coin jar. See `40-every-item.png` and `41-best-price.png`, and play with them.
  - Each item has its picture, its name and what was paid. Real items are written as printed, the samples with their full name. More than one is "2 × ...". There is no heart, because there is no better place to remember.
  - **When all items fit,** they all show, and there is no arrow. A few items spread out.
  - **When they do not fit,** half of the next item shows above a plain dotted line. Swipe the list to scroll at once. The keyboard can reach the last item and a screen reader can read all of them. The total stays in view, as does "Done" after a photo.
  - At the end is "You paid" with the bill, and one small line under it: "You got the best price", "Your receipt adds 6 new prices" or "Nothing to compare yet". Abroad it is "I only know Singapore prices".
  - After a photo the coin tag shows what was earned, and is not there when that is nothing. From the coin jar the shop and day are at the top, with no coin tag and no button.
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
