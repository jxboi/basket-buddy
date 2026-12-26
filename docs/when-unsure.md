# When the app is unsure

The second item on the roadmap. The rules are in the table in [design.md](design.md). This page says how each one works on sample data. All prices are invented. Never present them as real.

## Behaviour

- **An unclear item:** after the loading screen and before the savings, the basket holds the grocery and asks "Is this the 2 litre milk?", with the line from the receipt under it. "Yes" counts the item. "No" leaves it out. It asks only when the answer would change the result with the shops that are compared, and at most once for each receipt. Going back lets the shopper change the answer. The answer is kept, so the same receipt sent again is not asked about.
- **An item left out:** it is not listed and adds nothing to the saving. The bill stays the real one, so the item costs the same on both receipts.
- **No other price known:** the item is left out in the same way, and nothing is said about it.
- **An old price:** the item is listed last, with both prices and "seen 3 Nov" where the saving would be. It adds nothing to the saving. When a compared shop has a cheaper price that is not old, that one is used instead. When only old prices are cheaper, the answer is "Don Don Donki was your best pick".
- **A blurred or cut-off photo:** the camera notices straight away and stays. The photo shows with a dashed outline round the part that is missing, and the words say what went wrong. The round button takes it again. A bad photo earns no coins and hangs no receipt.
- **Trying a bad photo:** the test control has "Next photo": clear, blurred or cut off. It works with every receipt, for one photo, and then goes back to clear.

## Sample data

One more receipt, from Don Don Donki, total $36.90. It has 6 items and 3 new prices, so 15 coins.

| Item | On the receipt | Paid | Cheaper at | Price there | Saving |
|---|---|---|---|---|---|
| Toilet rolls | Toilet rolls 10s | 7.60 | FairPrice | 6.95 | 0.65 |
| Milk | Fresh milk, with no size | 7.20 | Sheng Siong | 5.95 | 1.25, only after "Yes" |
| Noodles | Noodles 5s | 3.50 | Sheng Siong | 2.85 | 0.65 |
| Kitchen towel | Kitchen towel | 7.90 | Giant | 6.10 | 1.80 |
| Green tea | Green tea 20s | 5.90 | Giant, seen 3 Nov | 4.90 | not counted |
| Mochi | Mochi 6s | 4.80 | no other price known | | |

| Answer | Saving | Could pay | Listed |
|---|---|---|---|
| Yes | $4.35 | $32.55 | Toilet rolls, Milk, Noodles, Kitchen towel, Green tea |
| No | $3.10 | $33.80 | Toilet rolls, Noodles, Kitchen towel, Green tea |

With FairPrice, Sheng Siong and Cold Storage taken off, "Yes" saves $2.30 and "No" saves $2.20. With FairPrice, Sheng Siong and Giant taken off, the milk is not cheaper at any compared shop, so the basket does not ask.
