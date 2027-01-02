# First slice

Opening → snap → loading → items → back to the opening screen, plus the profile and the coin jar. The goal is one receipt that works from start to finish on a phone, on sample data.

## In scope

- A web app sized for phones, 320 to 430 px wide. It runs locally, with no backend and no accounts. Only invited testers use the server, see [backend.md](backend.md). Everything on this page is about the samples that everybody else sees.
- One sample receipt and sample prices for six shops.
- State that carries across screens: coins, receipts, which shops are off the map and where the others stand.
- A test control outside the phone frame with "Start over", which puts everything back to the start. It is there only when the address has `?test`, so a shopper never meets it. A single line, "Every price, coin and date here is made up", stays outside the frame for everyone. On a phone both are below the app. The floor of the screen goes on there in the same colour, and the words start more than 100 px down, because Safari shows the first part behind its own buttons.

## Not in this slice

The phone's real camera, reading real receipts, real or shared prices, vouchers or anything of value for coins, real accounts, settings, sharing, notifications, location, app stores.

## Behaviour

- **Opening:** the basket says what the app does, and holds a receipt. It says this every time the screen opens, in other words each time, see [design.md](design.md). The screen has room to breathe: the words have no bubble, and the basket is about four fifths of the width of the screen, with clear space above and below it. The basket stays where it is when a tip brings a second line. Poking the basket brings the first tip with its grocery, then the next, and goes round again after the third. A tip that names a shop the shopper took off is skipped, see [shops-i-visited.md](shops-i-visited.md).
- **Camera:** a picture of the sample receipt stands in for the camera view, so no permission is asked for. The round button takes the photo. The cross goes back.
- **Loading:** ends as soon as the answer is ready, but always stays for about 2 seconds so that the receipt gets its walk. On sample data that is 2 seconds every time. A tap skips it. It leads straight to the list of items. There is no savings screen, and wherever these docs say "the savings" after a receipt, that is the list with its total.
- **Coins:** they have no screen of their own. At the top right of the list, the little jar with "+23" says what this receipt earned. It stands still. The new total is on the opening screen and in the coin jar. Tapping it opens the coin jar. 1 coin for each item on the receipt and 3 for each new price. The sample receipt has 8 items and 5 new prices, so 23 coins. The coins are added once, even if the page is reloaded or the shopper goes back and forward. On a receipt that was already sent there is nothing at the top right, and the list moves up to fill the space.
- **Items:** compare with every shop except the ones the shopper took off. An item counts when one of them sells it for less. Only the exact same brand and size counts, and every saving shows, however small. Under the name is the price that was paid. "All together" shows the sum, with what was paid and what it could have been.
- **The whole receipt:** the same list has everything that was bought, without a tap. What costs less elsewhere comes first, the biggest saving at the top, whatever the shop. Then a dotted line without words, and then the rest in the order of the receipt, each with the price that was paid. The list scrolls when it is too long, with "All together" and "Done" always in view. The last row in view is then cut in half, so it is clear that there is more, and the rows get a little taller or lower to make that fit. When everything fits with rows that are a little lower, it all shows. With nothing but savings there is no dotted line inside the list. The app is also a record of what was bought, so nothing on a receipt may be missing here. Why it is like this is in [see-everything-design.md](see-everything-design.md).
- **Liking an item:** a tap on any item keeps it for later. See [items-i-like.md](items-i-like.md).
- **Nothing cheaper:** when none of the compared shops is cheaper, the same yellow list shows every item with what was paid. At its end is "You paid", with "You got the best price" under it. The coin tag and "Done" are as always. See `41-best-price.png`.
- **After the first receipt** of someone who is not signed in, "Done" leads to the sign-in page first, once. See [account-and-animals.md](account-and-animals.md).
- **After "Done":** the opening screen shows the new number of coins, and the receipt appears in My receipts.
- **Snapping again:** the same sample receipt is a repeat and earns nothing, as in [same-receipt-twice.md](same-receipt-twice.md). "Start over" makes every receipt new again.
- **Profile:** three tabs for Receipts, Likes and Shops. Receipts opens first. Shops has the map and its plus button. See [My receipts](open-a-receipt.md#my-receipts). The path joins them from top to bottom. See [shops-i-visited.md](shops-i-visited.md).
- **Coin jar:** animals and [games](mini-games.md) hang above the jar on a line that swipes sideways. Tap an owned animal to use it, or a locked one to see its confirmation. See [account-and-animals.md](account-and-animals.md). Saved purchases open from [My receipts](open-a-receipt.md). The jar never looks fuller than it can hold.
- **The jar itself:** tap it and it gets a push, or hold it and shake it by hand. The jar really moves, and the coins only follow: gravity, the glass and the other coins push them, nothing else. They have weight, lag behind, bounce a little, roll and pile up again. None ever leaves the jar, however hard it is shaken. It looks surprised while it moves. The class `Coins` in `mockups/play/8-coin-jar.html` does this. Take its numbers from there. With reduced motion the jar stands still.
- **Settings icon:** none. The owner does not want a gear. The account is in the menu from the shopper's animal, see [account-and-animals.md](account-and-animals.md).
- **Closing the app:** coins, receipts, likes, animals, games, shops and their places are kept on the device.

## Sample data

The receipt is from FairPrice, total $51.95. Every item is one exact product, with its brand and size, and only the same product at another shop is compared. The names here are short: the full ones are in [more-receipts.md](more-receipts.md). Sample savings stay realistic: between 10 cents and $1 for one item, never more.

| Item on the receipt | Paid | Cheaper at | Price there | Saving |
|---|---|---|---|---|
| Rice 5kg | 14.90 | Sheng Siong | 14.10 | 0.80 |
| Eggs 30s | 8.90 | Giant | 8.50 | 0.40 |
| Kopi powder | 7.80 | Sheng Siong | 7.50 | 0.30 |
| Fresh milk 2L | 6.95 | Sheng Siong | 6.70 | 0.25 |
| Kitchen towel | 6.90 | Giant | 6.70 | 0.20 |
| Bread | 2.95 | nowhere | | |
| Bananas | 2.30 | nowhere | | |
| Tofu | 1.25 | nowhere | | |

What "All together" shows:

| Compared with | Saving | Could pay |
|---|---|---|
| Sheng Siong and Giant | $1.95 | $50.00 |
| Sheng Siong only | $1.35 | $50.60 |
| Giant only | $0.60 | $51.35 |
| Neither | none | "You got the best price" |

The items screen puts the biggest saving first, whatever the shop: Rice, Eggs, Kopi, Milk, Kitchen towel. Then come Bread, Bananas and Tofu.

At the start there are 120 coins from eight receipts: FairPrice 28 (22 Dec), Giant 19 (17 Dec), Sheng Siong 23 (12 Dec), FairPrice 11 (6 Dec), Cold Storage 8 (29 Nov), Sheng Siong 14 (22 Nov), Giant 6 (15 Nov), FairPrice 11 (8 Nov). FairPrice, Sheng Siong, Giant and Cold Storage are on the map. Don Don Donki and U Stars are new to her.

These numbers are invented. Never present them as real prices.
