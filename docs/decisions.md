# Decisions

Newest first. One line each: date, choice, reason.

- 2026-12-25: Other sample receipts are chosen in the test control, not in the phone. A real shopper has no such choice, so a button on the camera would be a second job for that screen and would have to be removed later.
- 2026-12-25: With more than six cheaper items, the list scrolls inside the yellow receipt and the total stays put. Shrinking the rows would make them unreadable, and leaving items out would make the total look wrong.
- 2026-12-25: Three more sample receipts, not one for every shop: a short one with a tiny saving, a long one over $100, and one where everything is cheaper. Each strains a different screen. Together they need ten more products.
- 2026-12-25: The loading screen lasts 4.6 seconds instead of 4, so the third shop comes to a stop before the screen changes. The judge suggested it.
- 2026-12-25: On the first map the shops stand up to 6 px from where the mock-up has them. On a small phone the mock-up's places touch each other, which left the arrow keys no room to move a shop.
- 2026-12-25: Claude built the whole first slice on one branch and one pull request, left unmerged for the verifier and the judge. The features share their screens and data, and the slice is what the owner wants to try.
- 2026-12-25: Claude chose Vite, React and TypeScript, with Vitest for the sums and Playwright for the screens. Common tools, no backend, and it runs with one command.
- 2026-12-25: Claude chose to scale the mock-ups down to a height of 690 and to share out any extra height between the parts. Nothing scrolls or is squeezed from 320×568 up.
- 2026-12-25: On a phone the test control sits below the app, one scroll down. There is no frame to be outside of, and people trying it must still be able to start over and read that prices are samples.
- 2026-12-25: The groceries in the list of items keep their small faces, as in the approved picture. "No face, legs or headline" is read as being about the list itself.
- 2026-12-25: When the saving is too small for its number to fit in the gap between the receipts, the number sits just above the gap. The receipts stay true to scale.
- 2026-12-25: The street on the loading screen always shows Sheng Siong, Giant and Cold Storage, whichever shops are awake. It is a scene, and at least two shops must pass.
- 2026-12-25: Cold Storage is #FF9D6B on the loading screen too. Its mock-up had #FF9D8A, but a shop keeps one colour everywhere.
- 2026-12-25: The back arrow on the coin jar returns to the screen before it, so from the profile it goes to the profile. The mock-up always went to the opening screen.
- 2026-12-25: A tap within a quarter of a second of a new screen is ignored. The main buttons share one place, so a double tap would skip a screen.
- 2026-12-25: The hold on the build is lifted. The owner asked for the project to be built from `features.json`, then the roadmap.
- 2026-12-25: Claude chose, for the first slice: a picture stands in for the camera, the same sample receipt can be snapped again and again, tips do not follow the shops that are awake, and the settings icon is left out. Each keeps the slice small. The owner has not reviewed these.
- 2026-12-25: The build is on hold. The owner wants the screens settled before any app code.
- 2026-12-25: Same workflow as Price Bodyguard: builder, verifier and judge, with no approval requests once the build starts. The owner asked for it.
- 2026-12-25: The repo is public. The owner chose to push it as it is.
- 2026-12-25: The coin jar page hangs receipts on a washing line that swipes sideways, newest first. A shopper soon has more receipts than fit.
- 2026-12-25: The profile is a map with the shopper's dog on it. The owner picked it from several versions.
- 2026-12-25: Coins come straight after loading, before the savings. The owner wants the reward to be instant.
- 2026-12-25: Coins depend on the number of items and new prices, and the screen shows only the total. The reasons made it complicated.
- 2026-12-25: Coins replace dollars in the jar. The owner wants a points system and has not decided what coins buy.
- 2026-12-25: The savings screen shows two receipts side by side. The owner picked it as the clearest of three.
- 2026-12-25: The app opens on a basket with a price tip, not on the camera. It must give before it asks.
- 2026-12-25: How to get real prices is parked. The experience comes first.
