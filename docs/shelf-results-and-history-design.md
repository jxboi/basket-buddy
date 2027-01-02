# Shelf results and My shelves

Draft for discussion. The first round is open.

## What happens now

After a scan with no cheaper comparison, the basket can say “3 prices added” without showing the products or their prices. With a cheaper comparison, the result lists the items that cost less elsewhere. The server already sends the accepted items and their prices for the current scan.

Shoppers have nowhere to reopen previous shelf scans. The shared price book stores the price for a product at a shop and place without recording who sent it or which other items were on the same scan. A later price can replace it. The shared prices cannot reliably recover a shopper’s past scans.

## Round 1

### Q1. Show the items immediately

**Recommendation:** Use the yellow results list for every successful shelf photo. Show each item’s name, pack size and shelf price. Put any cheaper matches first and the rest below the dotted line when there are both. Keep “Snap the next shelf” in view. Show the item count and the number of prices added separately.

| Example result | What the shopper can see |
| --- | --- |
| Three items, three prices added | All three named items with their shelf prices. Any cheaper matches come first. |
| Three items, no new prices | The same three named items and prices, with “No new prices”. |

The other option is to keep the basket summary and add “See items”. That keeps the summary screen, but checking a price takes a tap every time.

**Decision pending:** Should the result show every accepted item immediately, even when there are no cheaper matches or new prices?

### Q2. Find past uploads in Profile

**Recommendation:** Add a “Shelves” view under Profile. Start with scans newest first, grouped by shop and day. Each scan shows its item count and opens the original item list with the shelf prices from that scan.

| Starting point | What it makes easy |
| --- | --- |
| By scan | Reopen the shelf just photographed or find the items seen together on a particular visit. |
| By item | Look up one product across several uploads without remembering which scan contained it. |

**Decision pending:** Should Profile → Shelves open a history grouped by scan?

## Later rounds

Once the first choices are settled, decide where a scan is saved, how long it stays, how it can be removed, and whether it can follow the shopper to another phone. Also settle what counts as a history entry when the same shelf is scanned again. The design assumes no saved photos and no contributor identities in the shared price book.
