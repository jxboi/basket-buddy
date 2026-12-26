# First slice

Opening tip → snap → loading → coins → savings → items → back to the opening screen, plus the profile and the coin jar. The goal is one receipt that works from start to finish on a phone, on sample data.

## In scope

- A web app sized for phones, 320 to 430 px wide. It runs locally, with no backend and no accounts.
- One sample receipt and sample prices for five shops.
- State that carries across screens: coins, receipts, which shops are awake and where they stand on the map.
- A test control outside the phone frame with "Start over", which puts everything back to the start. Label it as a test control and say there that prices are samples.

## Not in this slice

The phone's real camera, reading real receipts, real or shared prices, vouchers or anything coins can buy, sign-up, settings, sharing, notifications, location, app stores.

## Behaviour

- **Opening:** the first tip shows at once. Poking the basket swaps the grocery and the tip, in order, and goes round again after the third. The tips stay the same whichever shops are awake.
- **Camera:** a picture of the sample receipt stands in for the camera view, so no permission is asked for. The round button takes the photo. The cross goes back.
- **Loading:** moves on by itself after about 4.6 seconds, and a tap skips it.
- **Coins:** 1 coin for each item on the receipt and 3 for each new price. The sample receipt has 8 items and 5 new prices, so 23 coins. The coins are added once, even if the page is reloaded or the shopper goes back and forward.
- **Savings and items:** compare only with shops that are awake. An item counts when an awake shop sells it for less. Both receipts on the savings screen are drawn true to scale, so the gap is the real saving.
- **Nothing cheaper:** when no awake shop is cheaper, the savings screen says "Good shop! Nothing cheaper nearby" and its button is "Done". There is no approved picture of this. Draw it in the same style and add it to `docs/for-owner.md`.
- **After "Done":** the opening screen shows the new number of coins, and the receipt hangs first on the washing line with today's date.
- **Snapping again:** the same sample receipt is a repeat and earns nothing, as in [same-receipt-twice.md](same-receipt-twice.md). "Start over" makes every receipt new again.
- **Profile:** tap a shop, or drag the dog to it, and he trots over and wakes it. Tap the shop he is at to put it to sleep. Drag a shop anywhere on the map and it never covers another. The path joins the shops that are awake, from top to bottom.
- **Coin jar:** receipts hang newest first and the line swipes sideways. Tap one and its coins leap out and drop back, while the top shows how many, which shop and which day. Then the receipt opens, see [open-a-receipt.md](open-a-receipt.md). The jar never looks fuller than it can hold.
- **Settings icon:** leave it off the profile until there is something behind it.
- **Closing the app:** coins, receipts, shops and their places are kept on the device.

## Sample data

The receipt is from FairPrice, total $51.95.

| Item on the receipt | Paid | Cheaper at | Price there | Saving |
|---|---|---|---|---|
| Rice 5kg | 14.90 | Sheng Siong | 12.90 | 2.00 |
| Eggs 30s | 8.90 | Giant | 7.50 | 1.40 |
| Kopi powder | 7.80 | Sheng Siong | 6.60 | 1.20 |
| Fresh milk 2L | 6.95 | Sheng Siong | 5.95 | 1.00 |
| Kitchen towel | 6.90 | Giant | 6.10 | 0.80 |
| Bread | 2.95 | nowhere | | |
| Bananas | 2.30 | nowhere | | |
| Tofu | 1.25 | nowhere | | |

What the savings screen shows:

| Awake | Saving | Could pay |
|---|---|---|
| Sheng Siong and Giant | $6.40 | $45.55 |
| Sheng Siong only | $4.20 | $47.75 |
| Giant only | $2.20 | $49.75 |
| Neither | none | nothing cheaper |

The items screen groups by shop: Sheng Siong first (Rice, Kopi, Milk), then Giant (Eggs, Kitchen towel).

At the start there are 120 coins from eight receipts: FairPrice 28 (22 Dec), Giant 19 (17 Dec), Sheng Siong 23 (12 Dec), FairPrice 11 (6 Dec), Cold Storage 8 (29 Nov), Sheng Siong 14 (22 Nov), Giant 6 (15 Nov), FairPrice 11 (8 Nov). FairPrice, Sheng Siong and Giant are awake. Cold Storage and Don Don Donki are asleep. The dog is at FairPrice.

These numbers are invented. Never present them as real prices.
