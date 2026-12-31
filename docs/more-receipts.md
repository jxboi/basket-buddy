# More than one receipt

The first item on the roadmap. The first slice worked for one receipt. This tries the same screens on three more, each picked to strain a different part. All prices are invented. Never present them as real.

## Behaviour

- **Choosing a receipt:** the test control outside the phone lists the sample receipts. Tapping one puts it in front of the camera and opens the camera screen. Nothing inside the phone mentions samples or choosing, because a real shopper would not have it. FairPrice is chosen at the start and after "Start over".
- **A photo keeps its receipt:** choosing another receipt changes only the next photo, never one already taken.
- **Camera:** every receipt fits whole inside the white corners. A short one is shorter paper, and a long one is further away.
- **Order of the rest:** the items under the dotted line are in the order of the receipt.
- **Items:** as many items show at once as the phone has room for: up to six at 390×844, and fewer on a small phone. With more, the items scroll inside the yellow receipt while "All together" and "Done" stay in view. The last one in view is cut in half, so it is clear there is more.
- **Coins and My receipts:** use the receipt that was snapped, with its own shop.

## Sample data

Each product has one price at each shop, in `src/data.ts`. Every receipt takes its prices from there, so two receipts and the opening tips can never disagree. A sixth receipt, from U Stars, is in [shops-i-visited.md](shops-i-visited.md). With no shop taken off:

| Receipt | Why it is here | Items | New prices | Coins | Paid | Could pay | Saving | Items that cost less |
|---|---|---|---|---|---|---|---|---|
| FairPrice | The first slice | 8 | 5 | 23 | 51.95 | 50.00 | 1.95 | 5 |
| Sheng Siong | Short, and almost nothing to save | 3 | 1 | 6 | 14.65 | 14.40 | 0.25 | 1 |
| Giant | Long, over $100, cheaper at FairPrice too | 17 | 10 | 47 | 107.95 | 103.25 | 4.70 | 13 |
| Cold Storage | The largest saving for its size, on every item, at three shops | 6 | 2 | 12 | 40.35 | 36.40 | 3.95 | 6 |

Items that cost less, in the order they are listed: the biggest saving first, and two that save the same in the order of the receipt.

- **Sheng Siong:** at FairPrice, Apples 0.25.
- **Giant:** Rice 0.90 at Sheng Siong, Toilet rolls 0.50 at FairPrice, Chicken 0.45 and Cooking oil 0.40 at Sheng Siong, Apples 0.35 at FairPrice, Milk 0.35 at Sheng Siong, Soy sauce 0.30 at U Stars, Yogurt 0.30 at FairPrice, Kopi 0.30, Noodles 0.25, Cheese 0.25 and Carrots 0.20 at Sheng Siong, Bread 0.15 at FairPrice.
- **Cold Storage:** Chicken 1.00 at Sheng Siong, Detergent 0.90 at Giant, Cooking oil 0.70 and Cheese 0.55 at Sheng Siong, Apples 0.55 and Tofu 0.25 at FairPrice.

## Every price

These go into `src/data.ts`. An empty cell means that the shop does not sell it, as far as the app knows. Mochi is 4.80 at Don Don Donki only, and Green tea was 5.60 at Giant on 3 Nov.

| Product | FairPrice | Sheng Siong | Giant | Cold Storage | Don Don Donki | U Stars |
|---|---|---|---|---|---|---|
| Rice | 14.90 | 14.10 | 15.00 | 15.10 |  |  |
| Eggs | 8.90 | 8.90 | 8.50 | 9.30 |  |  |
| Kopi | 7.80 | 7.50 | 7.80 |  | 8.20 | 8.00 |
| Milk | 6.95 | 6.70 | 7.05 | 7.30 | 7.20 |  |
| Kitchen towel | 6.90 | 6.90 | 6.70 |  | 7.20 |  |
| Bread | 2.95 | 2.95 | 3.10 | 3.30 |  | 3.15 |
| Bananas | 2.30 | 2.40 | 2.30 |  | 2.70 |  |
| Tofu | 1.25 | 1.30 |  | 1.50 | 1.45 |  |
| Cooking oil | 8.45 | 8.20 | 8.60 | 8.90 |  |  |
| Noodles | 3.05 | 2.85 | 3.10 | 3.30 | 3.25 | 3.30 |
| Chicken | 7.90 | 7.50 | 7.95 | 8.50 |  |  |
| Apples | 3.95 | 4.20 | 4.30 | 4.50 | 4.40 |  |
| Carrots | 1.90 | 1.65 | 1.85 | 2.15 |  |  |
| Soy sauce | 3.45 | 3.40 | 3.40 | 3.70 | 3.60 | 3.10 |
| Toilet rolls | 6.95 | 7.20 | 7.45 | 7.80 | 7.35 |  |
| Detergent | 10.40 | 10.30 | 9.90 | 10.80 |  |  |
| Yogurt | 4.80 | 4.90 | 5.10 | 5.30 | 5.40 |  |
| Cheese | 5.75 | 5.60 | 5.85 | 6.15 |  |  |
| Green tea |  |  |  | 6.20 | 5.90 |  |

## Every product

The checks and tables use the short name. The app shows the full one in the list and says it aloud, and the receipt in the camera has the printed one. The products are real ones that several shops could sell, never a house brand, but the prices are made up.

| Short name here | In the list | Printed on the receipt |
|---|---|---|
| Rice | SongHe Thai Rice 5kg | SongHe Rice 5kg |
| Eggs | Seng Choon Eggs 30s | S.Choon Eggs 30s |
| Kopi | Owl Kopi-O 30s | Owl Kopi-O 30s |
| Milk | Meiji Fresh Milk 2L | Meiji Milk 2L |
| Bread | Gardenia White Bread 400g | Gardenia White |
| Bananas | Dole Bananas | Dole Bananas |
| Tofu | Unicurd Silken Tofu 300g | Unicurd Tofu |
| Noodles | Koka Chicken Noodles 5s | Koka Noodles 5s |
| Chicken | Fresh Whole Chicken 1.2kg | Chicken 1.2kg |
| Apples | Royal Gala Apples 6s | Gala Apples 6s |
| Carrots | Australian Carrots 1kg | AU Carrots 1kg |
| Detergent | Top Detergent 3L | Top Deterg 3L |
| Yogurt | Marigold Yogurt 4s | Marigold Yog 4s |
| Cheese | Cowhead Cheese Slices 12s | Cowhead Chs 12s |
| Kitchen towel | Scott Kitchen Towel 8s | Scott Towel 8s |
| Cooking oil | Knife Cooking Oil 2L | Knife Oil 2L |
| Soy sauce | Tai Hua Light Soy Sauce 640ml | Tai Hua Soy |
| Toilet rolls | Kleenex Toilet Rolls 10s | Kleenex TR 10s |
| Green tea | Lipton Green Tea 20s | Lipton GrTea 20s |
| Mochi | Royal Family Mochi 6s | RoyalFam Mochi |
