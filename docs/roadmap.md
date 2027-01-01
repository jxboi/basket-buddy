# Roadmap

What to build after the first slice, in order, all on sample data. The order was proposed by Claude from the vision and design rules. The owner can change it at any time.

1. **More than one receipt.** Sample receipts from other shops and of other lengths, including a long one, so the savings and items screens are tried on more than one case. Details in [more-receipts.md](more-receipts.md).
2. **When the app is unsure.** The cases in `docs/design.md`: an unclear item, an old price, a blurred photo. Details in [when-unsure.md](when-unsure.md).
3. **The same receipt twice.** Notice a repeat and give no coins for it, in a friendly way. Details in [same-receipt-twice.md](same-receipt-twice.md).
4. **A new shopper.** The app with no receipts yet: an empty jar and no dog's name to greet. Details in [new-shopper.md](new-shopper.md).
5. **Open an earlier receipt.** Tap a receipt in My receipts to see its result again. Chosen by the owner. Details in [open-a-receipt.md](open-a-receipt.md).
6. **Shops I visited, and a shorter way to the answer.** Chosen by the owner after trying the app: a map of the shops visited, shops that can be taken off, a tag for new ones, the list of cheaper items straight after loading, and the test control out of sight. Details in [shops-i-visited.md](shops-i-visited.md) and [first-slice.md](first-slice.md).
7. **Items I like, and a clearer way to remove a shop.** Chosen by the owner: a heart on an item, a list of liked items on the profile, and "Remove a shop" in the plus menu. Details in [items-i-like.md](items-i-like.md) and [shops-i-visited.md](shops-i-visited.md).
8. **Signing in, and your animal.** Chosen by the owner: a sign-in page as a try-out, a menu from the animal on the profile, animals to unlock with coins, and a coin jar that can be shaken. Details in [account-and-animals.md](account-and-animals.md) and [first-slice.md](first-slice.md).
9. **Reading real receipts, for invited testers.** Chosen by the owner: a small server on the owner's Mac Mini, a vision model, and prices collected by hand. The public page stays on samples. Details in [backend.md](backend.md), [logic.md](logic.md) and [mac-mini.md](mac-mini.md).
10. **Short names and branches.** Chosen by the owner after his first real receipts: a table of what the short names mean, two AIs that have to agree on them, a private page to correct them, the branch of a shop and how far it is, and as few questions to shoppers as possible. Details in [logic.md](logic.md) and [backend.md](backend.md).
11. **The receipts of one shop.** Chosen by the owner after trying the app: tapping a shop on the map opens its receipts. Details in [shops-i-visited.md](shops-i-visited.md).
12. **A calmer opening screen, and one menu to add a receipt.** Chosen by the owner after using the app: more space on the opening screen, and "Snap my receipt" asks for the camera or a photo in one step. Details in [design.md](design.md) and [backend.md](backend.md).
13. **A picture for every item.** Chosen by the owner after using the app: one yellow list for every receipt, and the AI picks a picture for each item. Details in [open-a-receipt.md](open-a-receipt.md) and [backend.md](backend.md).
14. **My receipts.** The owner chose option B, a compact list across shops on a third profile tab. See [My receipts](open-a-receipt.md#my-receipts).

15. **Accounts for invited testers.** Chosen by the owner: sign up, sign in and sign out with email only, so that receipts come back on another phone. Details in [account-and-animals.md](account-and-animals.md), [backend.md](backend.md) and [logic.md](logic.md).
16. **Like any item.** Chosen by the owner: a heart on every item of a receipt, and the newest price under Likes. Details in [items-i-like.md](items-i-like.md) and [like-any-item-design.md](like-any-item-design.md).
17. **Mini games.** Chosen by the owner: four small games on the coin jar page that coins unlock. Details in [mini-games.md](mini-games.md).
18. **Snap a shelf.** Chosen by the owner, because receipts alone bring prices too slowly at the start: a tester snaps the price labels in a shop, sees what is cheaper elsewhere, and earns a coin for each new price. Off for testers until it was tried on about five real shelves. Details in [logic.md](logic.md#6-what-does-a-photo-of-a-shelf-bring), [design.md](design.md) and [backend.md](backend.md#photos-of-shelves).

Not without the owner: real receipts, prices or accounts for anyone but invited testers, vouchers, the location of the phone, notifications, publishing anywhere but GitHub Pages.
