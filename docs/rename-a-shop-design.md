# Rename a shop I visited

A shopper can give a visited shop another name. They tap the plus button on the map, then "Rename a shop", and every shop gets a small pencil. They tap a shop, type the name on a sheet and tap "Save". The new name shows everywhere in the app, also in prices. The name from the receipt is one tap away, and two shops cannot have the same name. Try it in [mockups/play/7-profile.html](mockups/play/7-profile.html).

Decided by the owner on 31 December 2026, in a grill, with the proposals by Claude below. **Built** on the same day. How the app behaves now is in [shops-i-visited.md](shops-i-visited.md#rename-a-shop).

## Terms

- **Printed name:** the name of the shop as the app read it from the receipt, such as "RACING WORLD (SINGAPORE)". The app uses it to recognise the shop. Avoid: real name.
- **Your name:** the name a shopper gives a shop. It changes what they see, not how the app recognises the shop. Avoid: nickname, alias.

## Why

The owner asked to be able to rename the shops on "Shops I visited". A printed name can be long or ugly, and the app can read it wrong. Two more reasons were offered and not chosen: a name of one's own, such as "Near office", and one shop that is on the map twice.

## Locked decisions

### Renaming starts from the plus button

Plus button, "Rename a shop", then tap the shop on the map.

| Option | Easy to use | Can be trusted | Fits the app |
|---|---|---|---|
| **Plus button, "Rename a shop", then tap the shop** | mixed | good | good |
| A small pencil beside the name on the shop's own page | good | good | mixed |
| Press and hold the shop on the map | mixed | mixed | mixed |

It works like "Remove a shop", and for every shop on the map. Its weakest rating is the number of taps, but a shop is renamed only once. The pencil on the shop's page is quicker, but a shop with one receipt has no page, and that is often the new shop somebody wants to rename. Press and hold is hidden, and easy to mix up with dragging.

### Your name shows everywhere

On the map, on the shop's page, in My receipts, on an opened receipt, in results, as in "−$0.80 at ...", and in likes.

| Option | Easy to use | Can be trusted | Fits the app |
|---|---|---|---|
| **Everywhere in the app** | good | mixed | good |
| On the map, its page and in My receipts, with the printed name in results and likes | mixed | good | mixed |

One shop then has one name, and nobody has to remember that two names are the same place. Its weakest rating is trust: all branches of a chain are one shop in the app, so with FairPrice renamed to "Near office", "at Near office" could be the price of another FairPrice. The other option avoids that, but gives one shop two names.

### Every shop on the map can be renamed

Also the six with a drawing of their own: FairPrice, Sheng Siong, Giant, Cold Storage, Don Don Donki and U Stars. A renamed shop keeps its drawing and colour.

| Option | Easy to use | Can be trusted | Fits the app |
|---|---|---|---|
| **Every shop on the map** | good | mixed | good |
| Only the plain ones, with a name from a receipt | mixed | good | mixed |

Any shop can be tapped, with nothing to explain. The weakest rating is the same as above: a renamed chain also gets that name in the prices of its other branches. With only the plain ones, some shops would do nothing when they are tapped.

### Two shops cannot have the same name

"Save" is refused with "You already have a shop with this name", under the field.

| Option | Easy to use | Can be trusted | Fits the app |
|---|---|---|---|
| **It asks for another name** | mixed | good | good |
| It is allowed, and two shops have the same name | good | mixed | mixed |
| The two become one shop, with all their receipts | good | mixed | mixed |

Every name on the map and in results then means one shop. The price of it: a shop that is on the map twice stays there twice. The same name for two lost because nobody could tell them apart in a price. Joining two shops lost because it is hard to undo after a mistake, and it is a change of its own.

## Routine choices

- **The printed name comes back with one tap.** Once a name was changed, the sheet has a small line under the field, "On the receipt: RACING WORLD (SINGAPORE)". Tap it to put that name back. The line is not there before the first change. Emptying the field to get the name back lost, because nobody would guess it.

## Verified facts

Read in the code and docs on 31 December 2026.

- For a shop without a drawing, the printed name is also its id (`shop` in `src/data.ts`). The map, the places, the receipts, the likes and the addresses of pages use it. So your name has to be kept beside the id, and never replace it.
- `store.ts` uses the shop's name to recognise a repeated receipt and to read its printed day (`partOf`, `printedDay`). These must go on using the printed name. With your name there, a receipt could earn its coins twice.
- Because the id stays, a new receipt with the same printed name joins the renamed shop. One that is read with another spelling is a new shop, without your name.
- The six shops with a drawing always show the app's own name, such as "FairPrice", which need not be what is printed on the receipt.
- On the map and on its page, a part in brackets at the end of a name is left out, and a long name takes smaller letters and two lines before it is shortened (`src/names.ts`).
- Shops in "More shops" are written in the same way as on the map.
- "Shop?", for a receipt that does not say its shop, is never on the map, so it cannot be renamed.

## Proposed by Claude, agreed by the owner afterwards

- **After "Save"** the pencils stay until "Done", as with the minuses of "Remove a shop", so several shops can be renamed.
- **Tapping "On the receipt"** fills the field, and "Save" confirms it.
- **When the sheet opens,** the present name is selected, so typing replaces it. The title is "Rename this shop".
- **40 letters at most.** Spaces at the ends are left out, and an empty name cannot be saved.
- **The same name** ignores capitals. The names of the shops with a drawing are refused as well, also when the shopper was never there, because they appear beside prices.
- **Brackets somebody types** stay. Only those in a printed name are left out on the map.
- **A shop taken off the map** keeps your name, also in "More shops". It can be renamed after it is brought back.
- **When the only receipt of a shop is deleted,** your name goes with the shop. The next receipt from there starts with the printed name.
- **Your names stay on the phone** with the other belongings: they are never sent to the server, "Delete account" clears them, and signing out and in keeps them.

## Risks

- **The keyboard.** The field and "Save" must stay visible above it. The drawing only guesses its height, and was tested in Chrome, not on an iPhone. The sheet now follows the real height of the keyboard. That is still to be tried on a real iPhone.
- A renamed chain makes a price of another branch look like the shop nearby. Watch for it with testers.
- If a shop takes the old printed name of a renamed shop, the renamed one cannot get that name back until the other changes. Refusing printed names of other shops too would prevent it.
- "Racing World" is allowed beside "RACING WORLD (SINGAPORE)", and the map then shows nearly the same name twice. Comparing without the part in brackets would prevent it.
- A long name is cut short in "at ..." prices.
- "On the receipt: Sheng Siong" is the app's own name for one of the six shops, not always what is printed.

- A receipt can come from a new shop with the very name that was given to another one. Both then have that name until one is changed.

## Deferred

- **Joining two shops that are the same.** Worth another grill when one shop really appears on the map twice.

## Open threads

None.

## Changed together with it

These changed when it was built: `shops-i-visited.md` (the plus button, the map and long names), `design.md` (the pencil and the sheet), `decisions.md`, the mockups `12`, `44` and `45` with the playable pages `7` and `11`, and `features.json`.
