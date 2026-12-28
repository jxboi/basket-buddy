# When the app is unsure

The second item on the roadmap. The rules are in the table in [design.md](design.md). This page says how each one works on sample data. All prices are invented. Never present them as real.

## Behaviour

- **An unclear item:** after the loading screen and before the savings, the basket holds the grocery and asks "Is this the 2 litre milk?", with the line from the receipt under it. "Yes" counts the item. "No" leaves it out. It asks only when the answer would change the result with the shops that are compared, and at most once for each receipt. Going back lets the shopper change the answer. The answer is kept, so the same receipt sent again is not asked about.
- **An item left out:** it is with the rest of the receipt, behind the arrow, and adds nothing to the saving. The bill stays the real one.
- **No other price known:** the item is left out in the same way, and nothing is said about it.
- **An old price:** the item is with the rest of the receipt, behind the arrow, with the price that was paid. Under its name is "5.60 at Giant on 3 Nov". It adds nothing to the saving. When a compared shop has a cheaper price that is not old, that one is used instead. When only old prices are cheaper, the answer is "Don Don Donki was your best pick".
- **A cut-off photo:** the shopper decides. A sheet slides up over the photo, as in `31-cut-off.png`: "Your receipt is cut off", "Do you still want to use it?", with the buttons "Yes, use it" and "No, snap it again". There is no outline and no "Oops". The phone's own back does the same as "No".
  - **"Yes"** goes on as usual, with the items that could be read. In the samples only the total is missing, so the result is the normal one.
  - **"No"** goes back to the camera, and nothing is earned. For testers the button says "No, pick another" and leads straight to choosing another photo, see [backend.md](backend.md).
  - Testers with real receipts never get the question about an unclear item, see [logic.md](logic.md). How a cut-off one works for real receipts is in [backend.md](backend.md).
- **A blurred photo, on the samples:** the camera notices straight away and stays. The photo shows with a dashed outline round the part that cannot be read, and the words say what went wrong. The round button takes it again. A bad photo earns no coins and hangs no receipt.
- **Trying a bad photo:** the test control has "Next photo": clear, blurred or cut off. It works with every receipt, for one photo, and then goes back to clear.

## Sample data

One more receipt, from Don Don Donki, total $35.70. It has 6 items and 3 new prices, so 15 coins.

| Item | On the receipt | Paid | Cheaper at | Price there | Saving |
|---|---|---|---|---|---|
| Toilet rolls | Toilet rolls 10s | 7.35 | FairPrice | 6.95 | 0.40 |
| Milk | "Meiji Milk", with no size | 7.20 | Sheng Siong | 6.70 | 0.50, only after "Yes" |
| Noodles | Noodles 5s | 3.25 | Sheng Siong | 2.85 | 0.40 |
| Kitchen towel | Kitchen towel | 7.20 | Giant | 6.70 | 0.50 |
| Green tea | Green tea 20s | 5.90 | Giant, seen 3 Nov | 5.60 | not counted |
| Mochi | Mochi 6s | 4.80 | no other price known | | |

| Answer | Saving | Could pay | Listed |
|---|---|---|---|
| Yes | $1.80 | $33.90 | Toilet rolls, Milk, Noodles, Kitchen towel, Green tea |
| No | $1.30 | $34.40 | Toilet rolls, Noodles, Kitchen towel, Green tea |

With FairPrice, Sheng Siong and Cold Storage taken off, "Yes" saves $0.80 and "No" saves $0.65. With FairPrice, Sheng Siong and Giant taken off, the milk is not cheaper at any compared shop, so the basket does not ask.
