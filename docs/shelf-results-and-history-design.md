# Shelf results and My shelves

After a successful shelf scan, show every accepted item and its shelf price in the yellow results list. Keep savings easy to spot and “Snap the next shelf” in view. Add Profile → Shelves for revisiting scans by shop and day. The shopper’s browser keeps the history, with a private account copy for signed-in testers.

[Interactive phone mock-up](shelf-results-and-history-visual.html). Tap “Snap the next shelf” to cycle through sample results. Open Profile → Shelves to revisit or remove a scan.

## Terms

| Term | Meaning | Avoid |
| --- | --- | --- |
| Accepted item | A product and shelf price that passed the shelf checks and came back in the result. | “Price added” as a count of all items read |
| Price added | A new or changed observation counted by the shared price book. | “Upload” or “item” as if they meant the same thing as an added price |
| Shelf scan | The accepted products and prices from one shelf result, with its shop and date. | “Receipt” and “saved photo” |
| Private shelf history | The shopper’s own saved scans in the browser and, when signed in, their account. | “Shared price history” |

## Why

The owner saw “3 prices added” after a shelf photo and wanted to see which products and prices those were. They also wanted somewhere to reopen the shelf items they had uploaded. The current result shows cheaper matches if there are any. The shared price book keeps observations by product and shop, with no shopper identity or scan grouping.

## Locked decisions

### 1. Show every accepted item after the scan

| Option | Shopper experience | Correctness | Risk | Running cost |
| --- | --- | --- | --- | --- |
| **A. Show every accepted item in the yellow result** | good | good | good | good |
| B. Keep a basket summary with a See items button | mixed | good | good | good |

Show the product, pack size and shelf price. Put items with cheaper matches first, sorted by savings, with the other accepted items below a dotted line when both groups are present. If no items have cheaper matches, show their shelf prices in one list. Keep “Snap the next shelf” in view while the list scrolls. Display the number of items and the number of prices added separately. Keep the item list when it says “No new prices.”

B adds a tap each time the shopper wants to check what the app read.

### 2. Find scans under Profile → Shelves

| Option | Shopper experience | Correctness | Risk | Running cost |
| --- | --- | --- | --- | --- |
| **A. Group scans by shop and day, newest first** | good | good | good | good |
| B. Start with individual products across uploads | mixed | good | good | good |

Each scan shows its item count and opens the items from that scan. Keep shelves separate from purchased groceries under Receipts. B makes a specific product easier to find across uploads but splits up the group the shopper photographed.

### 3. Keep a private account copy for signed-in testers

| Option | Shopper experience | Correctness | Risk | Running cost |
| --- | --- | --- | --- | --- |
| A. Keep the history on this device only | mixed | good | good | good |
| **B. Keep it on this device and sync to the private account when signed in** | good | good | mixed | mixed |

Guests can open their history in the same browser. Signed-in testers can reopen it on another phone. The signed-in copy belongs in the private account database, separate from shared prices. Save only the shop and place, scan day, and approved item names, pack sizes and shelf prices needed for history. Discard the photo. A avoids server storage but cannot bring history back on another phone.

### 4. Combine identical same-day scans

| Option | Shopper experience | Correctness | Risk | Running cost |
| --- | --- | --- | --- | --- |
| **A. Keep one entry for identical same-day scans** | good | good | good | good |
| B. Keep one entry per successful upload | mixed | good | good | good |
| C. Keep a scan only when it adds a shared price | poor | mixed | mixed | good |

Show the result for every successful upload. Use one history entry when the shop and place, day, accepted items and prices match. Save an entry on another day or when the shop, accepted items or prices differ. The label order does not change whether two scans match. B clutters history with copies. C hides visits when the prices had already been observed.

### 5. Merge local scans at sign-in

| Option | Shopper experience | Correctness | Risk | Running cost |
| --- | --- | --- | --- | --- |
| **A. Combine the browser and account histories at sign-in** | good | good | mixed | good |
| B. Ask separately whether to import guest scans | mixed | good | good | good |

Explain before sign-in that the shelf scans on this browser will join the account. Combine identical same-day entries. Signing out clears the account’s shelves from that browser once the private copy is safe, using the same behavior as receipts. B adds a decision to sign-in and makes accidental imports less likely. On a shared device, the sign-in wording needs to make A’s effect clear.

### 6. Keep the private history until the shopper removes it

| Option | Shopper experience | Correctness | Risk | Running cost |
| --- | --- | --- | --- | --- |
| **A. Keep scans until removed by the shopper** | good | good | mixed | mixed |
| B. Clear scans after 90 days and allow earlier removal | mixed | good | good | good |

Let the shopper delete a scan. Sync the removal to their other devices so an older copy cannot bring the entry back. Account deletion clears the private history. Keep the coins already earned and the anonymous shared prices when a private scan is removed. The normal expiry for shared price comparisons is independent of how long the shopper keeps the scan. B uses less storage but removes older scans the shopper may still want.

### 7. Mark the added items on mixed results

| Option | Shopper experience | Correctness | Risk | Running cost |
| --- | --- | --- | --- | --- |
| **A. Mark added items when only some prices were added** | good | good | good | good |
| B. Show the count only, with no row marks | mixed | good | good | good |

Use the server’s per-item save outcome to mark the rows. When all prices were added or none were added, use the summary alone. B leaves it unclear which rows make up the total on mixed results.

### 8. Reopen the original shelf prices

| Option | Shopper experience | Correctness | Risk | Running cost |
| --- | --- | --- | --- | --- |
| **A. Show the shop, scan date, items and original shelf prices** | good | good | good | good |
| B. Also show the cheaper-shop advice from that day | mixed | good | mixed | mixed |

Keep advice about cheaper shops on the immediate result. A saved scan is a dated record of the prices that appeared on that shelf. B keeps the old tips, but they take extra space and could be mistaken for offers still available today.

## Routine choices

- A scan needs at least one accepted item to appear in history. A read that ends with retry advice gives the shopper no item list to reopen.
- Show pack count and total weight when both identify the same item. Use the existing approved shelf size rule.

## Verified facts

- The current shelf response already returns accepted products and their prices. The client uses only the products with cheaper matches for the result list.
- The existing shared price book cannot recover a shopper’s old scans. Its records have no uploader or scan identity, and a later observation can replace the earlier price.
- Invited tester accounts already sync receipts and other personal app state in a private account record. The live app requires a mailbox before it offers sign-in.

## Risks

- Showing prices from an older scan can mislead shoppers if the date is hard to see. Keep the date visible when the scan is open.
- Someone signing in on a shared browser can import the guest scans on that browser. Explain this before sign-in.
- Sync needs to handle duplicates and removals across devices, including a phone that was offline when another phone removed a scan.
- A private history with no automatic time limit grows over time. Check the account record size and history list performance during implementation.

## Deferred

- A product-first lookup across scans can be reconsidered if people often search for one item across visits.
- The approved visual treatment, including the exact placement of Shelves in Profile and the added-price marker, is the next mock-up decision before building.

## Open threads

None from the interview. The implementation and user-facing mock-up are pending.
