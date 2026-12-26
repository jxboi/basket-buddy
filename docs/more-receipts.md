# More than one receipt

The first item on the roadmap. The first slice worked for one receipt. This tries the same screens on three more, each picked to strain a different part. All prices are invented. Never present them as real.

## Behaviour

- **Choosing a receipt:** the test control outside the phone lists the sample receipts. Tapping one puts it in front of the camera and opens the camera screen. Nothing inside the phone mentions samples or choosing, because a real shopper would not have it. FairPrice is chosen at the start and after "Start over".
- **A photo keeps its receipt:** choosing another receipt changes only the next photo, never one already taken.
- **Camera:** every receipt fits whole inside the white corners. A short one is shorter paper, and a long one is further away.
- **Savings:** always true to scale, however small or large the saving.
- **Items:** up to six items show at once, or five when one has the "New to you" tag, because its rows are taller. With more, the items scroll inside the yellow receipt while "All together" and "Done" stay in view. An item is cut off at the edge, so it is clear there is more.
- **Coins and the washing line:** use the receipt that was snapped, with its own shop.

## Sample data

Each product has one price at each shop, in `src/data.ts`. Every receipt takes its prices from there, so two receipts and the opening tips can never disagree. A sixth receipt, from U Stars, is in [shops-i-visited.md](shops-i-visited.md). With no shop taken off:

| Receipt | Why it is here | Items | New prices | Coins | Paid | Could pay | Saving | Items that cost less |
|---|---|---|---|---|---|---|---|---|
| FairPrice | The first slice | 8 | 5 | 23 | 51.95 | 45.55 | 6.40 | 5 |
| Sheng Siong | Short, and almost nothing to save | 3 | 1 | 6 | 13.75 | 13.50 | 0.25 | 1 |
| Giant | Long, over $100, cheaper at FairPrice too | 17 | 10 | 47 | 108.45 | 98.25 | 10.20 | 13 |
| Cold Storage | A large saving, on every item, at three shops | 6 | 2 | 12 | 47.50 | 36.10 | 11.40 | 6 |

Items that cost less, in the order they are listed:

- **Sheng Siong:** at FairPrice, Apples 0.25.
- **Giant:** at FairPrice, Toilet rolls 0.95, Yogurt 0.60, Apples 0.55, Bread 0.15. At Sheng Siong, Rice 2.30, Kopi 1.20, Milk 1.15, Cooking oil 1.00, Chicken 0.70, Cheese 0.60, Noodles 0.25, Carrots 0.25. At U Stars, "New to you", Soy sauce 0.50.
- **Cold Storage:** at FairPrice, Apples 1.25, Tofu 0.40. At Sheng Siong, Chicken 3.40, Cooking oil 2.05, Cheese 1.30. At Giant, Detergent 3.00.
