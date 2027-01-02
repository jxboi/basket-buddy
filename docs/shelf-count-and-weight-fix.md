# Shelf labels with count and weight

Keep the count and total weight when both are readable on the same label and describe the same pack. Use both measurements to identify the product and compare prices. One reading of the photo is enough.

## Terms

- **Pack count** is how many items the price buys, such as 10 eggs. Keep it separate from the total weight.
- **Total pack weight** is how much the whole pack weighs, such as 550 g. A per-100 g comparison price gives no pack weight.

## Why

The shelf photo showed the count and weight on each egg label. Basket Buddy still asked for the size. It can do this when the reader reports the count in the printed name and the weight in a separate field.

## Locked decision

**Keep both measurements from the same label and require both to match when comparing prices.**

| Option | Shopper experience | Correctness | Risk | Running cost |
| --- | --- | --- | --- | --- |
| **Keep count and total weight** | good | good | good | good |
| Use only the count for eggs | mixed | poor | mixed | good |
| Require both in the same part of the transcription | poor | mixed | good | good |

Count alone could compare 10-egg packs with different weights. Requiring both in the same part of the transcription would keep rejecting readable shelf labels when the reader puts the weight in its own field.

## Routine choices

- Keep the existing one-pack price requirement and the checks for clear labels, conflicting sizes, and numbers copied from the label.

## Verified facts

- A sample 10-egg label was rejected when the reader returned the count with the name and 550 g separately. It was also rejected when the size field listed both measurements.
- The same sample was accepted when both measurements were copied into the label text and only the weight was repeated in the size field.

## Risks

The real reader can still miss or misread a measurement. The live transcription of the reported photo is unknown.

## Deferred

None.

## Open threads

None.
