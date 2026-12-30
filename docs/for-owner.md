# For the owner

Things only the owner can settle. None of them stops the first slice.

- **Cat unlock rolled back.** Reload any Basket Buddy tabs left open from before the fix so they pick up the new save behavior. Coins, animals and receipts live in Safari, so the receipt server has no copy of an unlock or receipt that a tab already overwrote.
- **Older replacement receipts.** If an older whole photo replaced a cut-off receipt and only the first photo had a readable date, the app kept the day without remembering where it came from. Those older receipts keep their day without a badge. Replacements saved now remember the date source.
- **Setting up the server.** Only you can do it, because it needs your key, your Mac and real receipts: [mac-mini.md](mac-mini.md). Start with step 4, about 20 real receipts, before you invite anybody.
- **What could not be tried without your key and your Mac.** The steps in [mac-mini.md](mac-mini.md) are built and tested with a stand-in. Not tried for real: how well the model reads real receipts, also from shops that are not supermarkets, what one costs, whether OpenRouter has a provider for it that keeps nothing (`ZDR=on`, else set `ZDR=off`), turning iPhone photos into smaller ones in `bun run try`, starting with the Mac (`install-service`, `uninstall-service`, `restart`), Tailscale from Homebrew and its Funnel, the Mac's settings for energy and login, the native camera and photo choices on real iPhones, iPads and Android phones, and picking an iPhone's own HEIC photo from the album. The browser tests check how the app opens those choices and use generated photos.
- **Are these pictures right for testers?** There were no approved ones: [the basket when something goes wrong](pictures/cannot-read.png), [items the app does not know](pictures/unknown-items.png) and [an unknown invite](pictures/unknown-invite.png). They are also on the canvas with the other mock-ups. The app uses them until you say otherwise.
- **Is this rule for long names right?** A name that does not fit is shortened in the middle, such as "Kang Kang... Rice 5kg". The size of a product and the day of a receipt always stay. Recommended: yes. The app works this way until you say otherwise.
- **Check the logic without reading code:** [logic.md](logic.md) has the drawings and examples. If a row is not what you want, say its number, such as "D6 should be yes".
- **Cut-off receipt review.** The [agreed design](cut-off-receipts-design.md) goes straight to the result, saves immediately and shows what could be compared. Implemented on `cut-off-receipt-result`, awaiting independent verification. Earlier saved cut-off receipts show the visible sum and “End cut off”. They show a comparison count only if it was recorded.
- **Are these pictures right?** There were no approved ones: [a receipt from abroad](pictures/abroad.png) and [when all cheaper shops are far](pictures/all-far.png). The app uses them until you say otherwise.
- **Prices by hand.** About 50 things people buy often, at three or four shops, in `server/data/prices.csv`. Without them the app can read a receipt but has nothing to compare it with.
- **Is this picture right for the question about an unclear item?** There was no approved one: [question.png](pictures/question.png). The same goes for a [blurred](pictures/blurred.png) photo. The app uses them until you say otherwise.
- **Is this picture right for someone with no shops yet?** The app uses [this profile](pictures/new-profile.png) with a dashed outline where the first shop will stand.
- **Is this picture right for an earlier receipt with nothing cheaper?** There is no approved one. It is the yellow list of `41-best-price.png`, with the shop and day at the top. The same goes for one with nothing to compare. The app uses them until you say otherwise.
- **Is it right that a liked item keeps the price you liked?** It can be out of date after some weeks. Recommended once there are real prices: show the newest one with its day. The app keeps the old one until you say otherwise.
- **What should "Items I like" show before the first like?** There is no approved picture, so the app shows one large outline of a heart and no words: [no-likes.png](pictures/no-likes.png). It stays like this until you say otherwise.
- **Is it right that an opened receipt keeps that day's prices?** Recommended: yes, with its day at the top. The app works this way until you say otherwise.
- Which shops should be compared for someone new? Recommended: all of them, so the first receipt gets a full answer. The app works this way until you say otherwise.
- **Is it right that a shop you took off stays off when you snap a new receipt from it?** Recommended: yes, only you bring it back.
- **The saving can need several trips.** The total adds up the cheapest shop for every item. The owner has parked this one.
- Is 28 days right for a price that is too old to count? The server works this way until you say otherwise.
- **Real accounts.** The sign-in screens are a try-out. To make them real you need to choose a server and who pays for it, set up Apple and Google, and write the terms and the privacy page under Singapore's PDPA. Nothing of this starts before you say so.
- Are the prices of the animals right? Cat 60, rabbit 90, otter 120, panda 200, penguin 300. A receipt earns about 5 to 30 coins, so the cat takes a few receipts and the penguin some months of weekly shops.
- Should coins ever be worth something outside the app, such as vouchers, and who pays for it? Until this is settled the app promises nothing.
- Is 1 coin for each item and 3 for each new price the right balance?
- Should a receipt that was already sent earn nothing? Recommended: yes, nothing. The app works this way until you say otherwise.
- **How far is too far?** The app starts with 2 km from the shop on the receipt, in a straight line. Say another number and it changes.
- **The map service needs an account.** OneMap, the government's own, stopped answering without one in December 2026. It is free, but only you can make it: step 13 in [mac-mini.md](mac-mini.md). Recommended: yes. Until then tips name the shop without how far it is, and no shop is marked as far. Before a public launch, check its terms: sources disagree on whether commercial use is free.
- **What could not be tried of the two AIs:** Claude Haiku through OpenRouter with your key, so how often both agree on real receipts, what it costs, how fast it is, and whether a provider takes it with zero data retention. All of it was tried with a stand-in. `bun run try` shows all four, see step 4 in [mac-mini.md](mac-mini.md).
- **What could not be tried of the page for the names:** Tailscale Serve on your Mac, the page on a real phone, and OneMap with a real account. All three were tried with a stand-in.
- Does a different brand of the same item count as cheaper, or only an exact match? Recommended: only an exact match at first, because one wrong match loses trust.
- Which household comes first: families, couples or people living alone?
- What is the final name? Basket Buddy is a working name and has not been checked against other apps.
