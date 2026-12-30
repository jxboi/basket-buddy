# Cut-off receipts

When a shopper submits a photo that cuts off the receipt but shows at least one whole item, open the result as soon as reading finishes. Save the receipt and award its coins at that point. Put any savings first, then explain that the end is cut off, show how many items were compared, and offer another photo. Any amount shown for the cut-off receipt describes the visible items.

## Mockups

These phone-sized mockups use sample prices. They show the proposed screens after the photo has been read.

| Savings found | No comparisons available | Saved receipt |
| --- | --- | --- |
| <img src="mockups/cut-off-receipts/savings.png" width="260" alt="Savings appear above the cut-off notice, comparison count and retry button."> | <img src="mockups/cut-off-receipts/no-comparisons.png" width="260" alt="No prices to compare yet, with the visible items amount and a retry button."> | <img src="mockups/cut-off-receipts/saved-receipt.png" width="260" alt="Saved FairPrice receipt showing eight items, their amount and the cut-off label."> |

## Terms

- **Whole item** means an item whose name and price are both readable. Avoid “half line” in shopper-facing wording.
- **Compared item** means a whole item with a price the app can use for comparison. Avoid “checked” when it could mean either read or compared.

## Why

Review what happens when a shopper submits a cut-off receipt. The current confirmation asks them to decide whether to use the photo before they see its value. Long receipts can still contain enough readable items to give a useful result.

## Locked decisions

### Show the result immediately

| Option | Experience | Correctness | Risk | Recurring cost |
| --- | --- | --- | --- | --- |
| **Show the result, flag the cut and offer another photo** | good | good | mixed | good |
| Keep the confirmation and show the number of readable items | mixed | good | good | good |
| Keep the existing Yes or No confirmation | mixed | good | mixed | good |

Even with an item count, the confirmation adds a step before the shopper can see the comparison. The current confirmation also gives them little basis for their choice. The immediate result makes it easier to decide whether to retry. Its main risk is that someone overlooks the warning and reads the result as covering the whole shop.

### Save and award coins immediately

| Option | Experience | Correctness | Risk | Recurring cost |
| --- | --- | --- | --- | --- |
| **Save and award coins when the result appears** | good | good | mixed | good |
| Preview and require “Keep receipt” to save | mixed | good | good | good |

The preview adds an explicit opt-in, but a shopper can leave and lose the result they already waited for. With immediate saving, cancelling the picker returns them to the saved result. A matching fuller scan replaces the earlier scan and awards only the additional coins. The trade-off is that an unwanted scan may remain in history, especially if the next photo cannot be matched to it.

## Routine choices

- Show the number and sum of visible whole items, for example “8 items · $24.50”, on the result and in history. A discount cut out of the photo can make the final payment lower than the sum, so the amount is labelled with its item count.
- Keep savings first. Put “End cut off · 3 of 8 items compared” just below, with “Pick another photo” readily available. The numerator counts items with usable comparisons and the denominator counts whole items read. Any best-price claim applies only to the compared items. If zero items have comparisons, show that count and omit the best-price claim.

## Verified facts

- The current real-receipt flow holds the parsed answer and photo for the confirmation. Accepting continues with the existing read. Declining opens photo choices and discards the pending result.
- The real reader keeps only lines with readable names and prices. The current no-whole-items path offers “Try again” without saving or awarding coins. Keep that path.
- The existing history logic replaces a matching cut-off receipt with a fuller scan and awards only the missing coins. Repeating the same photo earns nothing. Prices from cut-off receipts are kept for history only under the existing server rules.

## Risks

- The warning and comparison count must be visible without expanding the list. At small phone sizes or larger text sizes, check that the retry is reachable and the savings claim stays close to its scope.
- A fuller photo may fail to match the earlier scan. Keep the existing match safeguards so a different shopping trip does not overwrite the first receipt.

## Deferred

None.

## Open threads

None.
