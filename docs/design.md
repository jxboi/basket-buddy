# Design rules

How the app looks, reads and moves. The judge checks every screen against this page. The approved screens are in `docs/mockups/`, and working copies are in `docs/mockups/play/`.

## The rules

1. **Value first.** Give something useful before asking for anything: no camera, sign-up or permission request on opening. This rule outranks the rest.
2. **Fun to use.** It should feel like play. Groceries, shops and receipts have faces and react to a tap.
3. **Simple, not complicated.** When a screen feels busy, take something away. Decoration that does nothing goes first: every picture shows something, or does something when tapped.
4. **One job per screen.** A new task gets its own page and is never squeezed into an existing one.
5. **Let the design say it, not text.** Assume the user is smart. Leave out labels and lines that repeat what the picture shows. Add words only when the picture fails.
6. **Nothing competes with the main thing.** The saving comes first, and coins never get in its way. Back and close are plain icons with no background. Buttons sit at the bottom, never on top of a drawing.
7. **Even and aligned.** Gaps above and below an element match. Icons and text line up with the content under them.
8. **No lazy repeats.** The same character never appears twice on one screen, and a scene is not reused for a different job. In a game a grocery can come again.
9. **Information pages stay plain.** The list of items has no face, legs, headline or back arrow, only what the receipt earned at the top right, and a small heart on each picture. Words, not icons, say which shop. A saved receipt names its shop and day beside the back arrow, because there are many of them, and has a small plum bin at the right. Characters belong where there is little to read.
10. **Trust before savings.** Hide a doubtful match rather than inflate the number.

## Screens

| Screen | Picture | Its one job |
|---|---|---|
| Opening | `1-open.png` | Say what the app does for you |
| Camera, on the samples | `2-camera.png` | Take the photo |
| Adding a receipt, for testers | `38-add-receipt.png`, `39-before-first-photo.png` | Choose the camera or a photo |
| A failed photo of a shelf | [shelf.png](pictures/shelf.png), or play with `59-simpler-shelf.html` | Say what went wrong with the photo, and show what a good one looks like |
| The wait for a shelf | the same | Say where the shelf is, in one line, while the photo is read |
| Shelf answer | [Shelf results mock-up](shelf-results-and-history-visual.html) | Show every accepted shelf price and what is cheaper elsewhere |
| Loading | `3-loading.png` | Make the wait fun |
| Question | none approved yet, see [question.png](pictures/question.png) | Ask about one unclear item |
| Items, nothing cheaper or nothing to compare | `40-every-item.png`, `41-best-price.png` | Show what was bought, and whether the price was good |
| Pictures of items | `42-item-pictures.png` | Make every item easy to recognise |
| The same list, scrolled to the end | `15-whole-receipt.png`, `16-opened-whole.png` | Show everything that was bought |
| Items, sent again | `14-sent-again.png` | The same, with no coins earned |
| Items | `6-items.png`, `17-liked.png` | Show what costs less, and where. The first thing after loading |
| Profile | `7-profile.png`, `11-new-shop.png` | Show earlier receipts, likes and the shops visited |
| My receipts | [Option B, compact list](../public/receipt-ideas.html) | Find a saved receipt across shops |
| Receipts of a shop | `37-shop-receipts.png` | Show what was bought at one shop, and when |
| Remove a shop | `19-remove-shop.png` | Take shops off the map |
| Rename a shop | `44-rename-shop.png`, `45-new-name.png` | Give a shop another name |
| Items I like | `18-items-i-like.png` | Show what the shopper wants to remember, and where |
| Menu on the profile | `12-menu.png` | Lead to what else there is to do |
| More shops | `13-more-shops.png` | Bring a shop back to the map |
| Coin jar | `8-coin-jar.png`, `28-jar-shaken.png` for shaking | Show the balance and animals it can unlock |
| Coin jar with games | `49-mini-games.png` | The same, with games between the animals. This one is newer, and shows two of the four games |
| Games | `50-catch.png`, `51-tower.png`, `56-chop.png`, `57-durians.png` | Play for a minute |
| Sign in | `46-email-only.png` | Offer to keep the receipts |
| Code | `22-code.png` | Ask for the six numbers |
| Menu from the animal | `23-my-menu.png`, `48-sign-out.png`, `24-delete-account.png` | Lead to the animals and the account |
| Animals | `25-animals.png`, `26-unlock.png`, `27-unlocked.png` | Choose an animal, and unlock more |
| Opened receipt | `9-opened-receipt.png`, `43-delete-receipt.png` | Show an earlier result again, and delete it |

## Colour

| Colour | Hex | Use |
|---|---|---|
| Pink | #FFC2D4 | Background |
| Deep pink | #FF9DB9 | Floor, coin tag |
| Plum | #4A1030 | Words, eyes, main buttons, the pencil on a shop |
| Basket red | #F2455B | The basket, shoes, pegs, a liked heart, the minus on a shop |
| Cream | #FFF6E6 | Shop walls, the sheets with more shops, with animals and with the name of a shop |
| Dark red | #C2263D | "Delete account" and "Delete" only. The bin on a receipt is plum |
| Yellow | #FFD34E | Coins, the cheaper receipt, "Items I like" |
| Light brown | #A87430 | The outline of a heart, on yellow only |
| Coin edge | #F2B63B | Ring on a coin |
| Brown | #6B3420 | Small words on yellow |
| White | #FFFFFF | Speech bubble, receipts, jar |
| Sky and street | #BFE6F5, #8CCBE3 | Loading screen, sky blue also for My receipts |
| Table and shelf | #D9A47C | Camera screen, and the picture of a good photo of a shelf |
| Grass and path | #BFE8CF, #F6E2B0 | Profile map, and the grass behind the receipts of a shop |
| Dark grass | #A6DDB8 | The ground a shop stands on with its receipts |

Each shop keeps one colour everywhere: FairPrice #6FA8F5, Sheng Siong #FFD34E, Giant #8FDDB4, Cold Storage #FF9D6B, Don Don Donki #B79CF0, U Stars #5FC4C0.

Font: Fredoka, large and rounded, with a sans-serif fallback.

## Characters

Simple flat shapes with two eyes and a small mouth. Calm, not cheeky. Every grocery has its own shape, so it is recognised without a label. The basket holds one grocery at a time. The shopper is an animal with a receipt in its mouth, never a grocery: the dog at first, and others can be unlocked. On the opening screen it leads to the profile, and on the profile it opens a small menu.

## Motion

- Things hop, bob and pop. Motion always answers a tap or shows what changed.
- Two things never make the same move at the same time. On the opening screen the dog tilts its head and the coin jar stays still.
- Dragging follows the finger from the first pixel, and a dropped thing settles softly.
- After a receipt, the list slides out from its top edge like a receipt from a till, in under a second. It can be used at once. Nothing else moves: the little jar with "+23" is there and stands still, with no falling coins and no confetti.
- "Remove a shop" makes the shops shake twice, never on and on, and each minus shakes with its shop. The pencils of "Rename a shop" only pop up, because nothing is taken away. A liked heart pops once.
- The coin jar follows real physics: the jar moves, and the coins react to it. Nothing pushes a coin by itself.
- If the phone is set to reduce motion, show the finished screen at once. A game still moves, because that is the game, but nothing shakes or flies about.

## Wording

Short, cheerful lines, the way a friend would talk. Never "You overpaid".

- **Opening:** "I'll find where it's cheaper" on the first visit. After that the line is another one each time the screen opens, in this order: "Same groceries, smaller bill", "Let's find a better price", "Is it cheaper next door?", "Your next shop could cost less", "Who sells it for less?", and then the first again. Every line says what the app does, fits on two lines, and has no price in it. There is nothing under it, because the button already asks for the receipt. The words stand in the middle, straight on the pink, without a speech bubble. There is a receipt in the basket. Each poke then brings a tip: "Psst! Eggs are $8.50 today" with "Seng Choon 30s at Giant", "Rice is 80¢ off its usual" with "SongHe 5kg at Sheng Siong", "Skip Meiji milk at FairPrice" with "25¢ less at Sheng Siong".
- **Items:** the exact product, such as "Meiji Fresh Milk 2L", never only "Milk". The name is at the left, on up to two lines, evenly broken. When it does not fit, a model number is shortened first, so that "WASHER" or "FRIDGE" stays. At the right is how much less, "−$0.80", with "at Sheng Siong" under it, so it reads as one sentence. Under the name is the price that was paid, small and without a label, such as "14.90", so every row can be checked against the paper receipt. No old and new price in the row. What the receipt earned: the little jar from the opening screen with "+23", and no total.
- **When there are savings and other purchases:** one list that scrolls. The savings come first, the biggest at the top, then a dotted line with no words, then everything else. The other items are calmer: thinner letters, smaller rows, their name and the price that was paid, no minus, and a smaller heart.
- **Opening button:** "Snap my receipt".
- **Snap a shelf:** "or snap a shelf" in small letters under the opening button. It opens the same as "Snap my receipt", with no page before it: the phone's own menu with the camera and the photos. While the photo is read, the street of "Checking the shops..." gets smaller and the shop is asked on the same screen: "Which shop?" with "Popular Bookstore at Bedok Mall" as the example in the field, and "Next". On another day it asks "Still at Giant, Suntec City?" with "Yes", and "Change" in small letters. In the same visit it asks nothing. The shop stands small at the bottom of the street, with "Change". After the first letter the rest of the best name stands in grey in the field, and the names that fit drop down under it, with the typed letters thicker. A tap on a name or "Next" takes it, and "at" comes by itself after a shop. A tap on a place is the end. FairPrice needs no place, so picking it is the end too. Nothing drops down before a letter is typed. At the bottom, small: "Map data: Overture, © OpenStreetMap". The yellow list shows every accepted item with its shelf price and a heart on its picture. Savings come first, biggest first, with a dotted line between these and the rest when both are on the list. Below the rows are the item count and the number of prices added, with coins by the little jar. When only some prices were added, those rows say "Added" beside their price. The same shelf again keeps its list and says "No new prices", with no jar. "Snap the next shelf" stays in view while the list scrolls. It keeps the shop and opens that menu. When a photo brings nothing, one screen has the message, one thing that helps, a picture of two shelves taken close, and "Try again", which opens that menu: "Too many labels" with "Get about 10 in the photo", "I need the size too" with "Show the size on the label", "I can't see the price" with "Get the price sign in the photo", "I can't tell what it is" with "Show the name on the label", or "I can't read these labels" with "Go a bit closer". A label takes the place of the receipt on the street. Never push anybody to take photos in a shop.
- **Camera:** "Fit the whole receipt".
- **Loading:** "Checking the shops..."
- **Bad photo:** “Oops, this bit is blurry”. “Oops, the end is cut off” when no whole item can be read.
- **Question:** "Is this the 2 litre milk?" Buttons: "Yes", "No".
- **Items:** "All together". For an old price: "5.60 at Giant on 3 Nov". Button: "Done".
- **Profile:** three tabs in a row, "Receipts", "Likes" and "Shops". The selected one joins the sheet of the same colour. The headings are "Items I like", "Shops I visited" and "My receipts". Receipts opens first. The coin tag starts at 120 on samples. No greeting and no name. Menu: "Snap a receipt", "More shops", "Rename a shop", "Remove a shop". While renaming or removing: "Done".
- **Rename a shop:** "Rename this shop", "On the receipt: Giant", "Save". For a name that another shop has: "You already have a shop with this name".
- **Receipts of a shop:** the name of the shop at the top, and on each paper "28 Dec" with "$27.72". A cut-off one shows how many items its amount covers, with “End cut off”.
- **Items I like:** "Items I like" as the title. Each item with its newest price, "6.70", and "at Sheng Siong" under it.
- **Sign in:** "Keep your receipts" with "Don't bin it, scan it", "Your email", "Send me a code". Then "Check your email" and "Send it again". After it, once: "Your receipts are safe now" or "Welcome back!". "Scan" only here, for the rhyme with "bin". Everywhere else it is "snap".
- **Sign out:** "Sign out?", "Your receipts are safe with" and the address, "Sign out", "Stay".
- **Animals:** "Pick your animal", "Unlock for 60 coins", "80 more coins to go".
- **Adding a receipt, for testers:** "Take a photo" and "Pick from my photos".
- **For testers:** "Your photo is read by AI, and we don't keep it. We only keep the prices and the shop." "I only know Singapore prices". "Shop?" for a receipt without one. "Your receipt adds 6 new prices" or "Nothing to compare yet" under "You paid". "I can't read it right now", "No receipt in the photo", "That's all for today".
- **For testers, chosen by Claude:** "This photo is blurry", "I can't open this photo", "I don't know this invite" with "Ask for a new link, or look around first" and "Look around". More than one of an item: "2 × Koka Chicken Noodles 5s".
- **Opened receipt:** "Giant, 17 Dec" and "All together". No button. After a tap on the bin: "Delete this receipt?", "You keep your coins", "Keep it", "Delete".
- **Coin jar:** "120 coins", in the middle of the row with the back arrow, like the shop and day on an opened receipt. Six animals and four games hang right under it, in turn as long as there are games, and the big jar fills the rest of the page. The line swipes sideways, and on the way back from a game it stands where it was left. The animal being used says "In use". Other owned animals say "Use". Owned animals have a mint checkmark. Locked animals have a padlock and show their coin price. See [ownership option B](../jar-ideas.html?ownership#b). An animal that costs more than the balance is grey. The price and paper keep their usual colours, and the slip can still be tapped. Before the first receipt the same prizes hang above an empty jar with "0 coins".
- **Games:** "Catch!", "Tall tower", "Chop chop!" and "Durian down!". An unlocked one says "Play", and so does its card after "Unlock for 30 coins", with "Later" under it. In a game only "Yum!", "Nice!", "Great!", "Ouch!" and "Perfect!", "Perfect ×2", "Nice! +3", "Great! +4", "Chop chop! +5". At the end: the score, "Best 21" or "Your best yet!", "Play again" and "Done". Durian down! has levels in place of a score: "Level 3", "2 durians left", "Try again", and "All clear!", "6 levels". See [mini-games.md](mini-games.md).
- **Nothing was cheaper:** "You paid", with "You got the best price" under it, at the end of the yellow list. It is the same screen as for a receipt with nothing to compare, and only the small line differs. Button: "Done". Never "nearby". Where the app knows how far a shop is, it says "600 m away", or "Far, 18 km" in a small tag beyond 2 km, see [logic.md](logic.md).

## When the app is unsure

Doubtful items stay out of the total. How each case works is in [when-unsure.md](when-unsure.md).

| Situation | What the shopper sees |
|---|---|
| Item read, but product or size unclear | The basket asks: "Is this the 2 litre milk?" |
| No other price known | The item stays out of the result |
| The other price is old | The price with the day it was last seen |
| Photo blurred | The camera again, showing which part |
| Photo cut off | The result opens straight away with a cut-off notice, comparison count and “Pick another photo”. With no whole item, the basket offers a new photo |
| Nothing was cheaper | "You paid" and "You got the best price" |

## Access

Large tap targets, dark words on light colours, and a spoken label for every character. Anything that can be dragged also works with a tap or the keyboard.

## Tried and dropped

The owner rejected these. Bring one back only if the owner asks.

- Opening straight on the camera: it asked before it gave anything.
- Openings as a price list, a cheapest-shop table or a buy-now-or-wait chart: they felt like Excel.
- Opening on a shelf of sleeping and awake groceries, and on a guess-the-price game: the basket won.
- A small egg or a plain person as the profile icon: the egg appeared twice on one screen, and the person was boring.
- The coin jar moving together with the dog.
- Extra groceries, dots and patterns on the basket: too much going on.
- A cheeky face on the egg.
- The basket chewing the receipt as the loading screen: the same character, reused.
- "I found you $6.40" on the savings screen: not clear what it meant.
- "See items" and "Plan my next shop" buttons: sloppy and confusing.
- A headline, face or legs on the list of items, and a white circle behind the back arrow.
- "Sort them by shop" and a page of items by shop: redundant.
- Dollars saved in the jar: replaced by coins.
- "8 items +8" and "5 new prices +15" on the coins screen, and "143 in your jar" under it: they complicated it.
- "More items, more coins" on the coin jar page.
- Big profile picture, big red coins card and plain on-and-off buttons for shops on the profile.
- The shop under the name of an item: it looked like the shop where it was bought.
- "New to you" on a tag: it took space, and could be about the item or the shop. A dashed shop in its place: too many icons.
- Items grouped under "Cheaper at Sheng Siong", or an arrow to a box with the shop and its price: confusing. Icons for shops: not needed.
- Other ways to show the whole receipt: a fold in the paper, a rolled-up end, groceries that peek out, more paper under the torn edge, a plus in the line, or a line of words.
- A down arrow above "All together" that showed the rest of the receipt: a tap was needed before everything could be seen.
- Other lists with everything in view: in the order of the paper receipt, two tabs, or only the savings here. The savings would be scattered, tabs still need a tap, and leaving the rest out hides what the owner wants to check.
- The price that was paid under the saving, and both prices as "14.90 → 14.10" in a row.
- A heart in a column of its own on every item: too much room. No heart until the first tap: nobody would find it.
- Marking the shops on the map where something was liked: a heart (not original), the item on the roof (some always blend into the road), the item in the arms of the shop, a laughing face, pink cheeks, sunglasses, a flag. The owner took out liking a shop altogether.
- A card with liked items that opens from a shop, and a page "My good buys" with a stall for each shop.
- Two titles side by side to switch between shops and items: the owner preferred two layers.
- Removing a shop with a tap on it, a line of words, a "Remove" button on a card, or by dragging it to the corner. Shops that keep shaking: weird.
- "Rice" or "Milk" as the name of an item: that is a kind of product, and a shopper cannot tell that it is the same thing.
- A coin in place of the jar beside "+23": a flat one, a smiling one, a little stack and a chunky one. The owner liked none of them.
- "FairPrice was your best pick" as a screen of its own: it looked almost the same as "Receipt added!".
- The white receipt with feet and "Receipt added!": a second kind of list for the same thing, without pictures. The coins say that it counts.
- A price tip as the first message: it did not say what the app is about. The tips come after a poke.
- "120 coins" on a row of its own under the back arrow in the coin jar: empty space for nothing.
- "Hi, Mei!" on the profile: not needed, and it made the top row cluttered.
- The back arrow on a row of its own on the profile, with "120 coins" under the name: too much empty space, and less room for the map.
- Other profile ideas: rows of little shops, a fridge door, a town with plots, near and far hills.
- The latest receipt peeking out of the basket on the opening screen, with "You can save $5.60 next time": receipts open from a shop or My receipts.
- "Good shop! Nothing cheaper nearby": not true when a shop was left out. "Nothing cheaper at your shops", also with "2 shops are off your map" under it: the owner preferred to name the shop.
- A savings screen between the loading and the list, with one big "$6.40 less": the list says the same at the bottom, so it was a tap for nothing.
- "Cheaper elsewhere" above the list: the owner preferred just the list.
- Two receipts side by side, "You paid" and "Could pay", with "−$6.40" in a dashed box and lines that stand for items: too crowded, and the saving was there twice.
- "Hey, we've met!" on a screen of its own for a receipt that was already sent, and "Already counted" by the coin tag: an extra step, and more to read.
- A coins screen of its own between the loading and the savings, and coins that fall over the savings: coins are not the main reason to use the app.
- A picture of the dog on the profile that does nothing, and a green bush on the map: they had no purpose.
- A gear for the account, and "Sign out" and "Delete account" under the animals: the owner wanted a small menu from the animal instead.
- Separating where animals were unlocked and where they could be used. The approved coin jar and profile picker each do both.
- "Continue with Apple" and "Continue with Google" on the sign-in page: the owner chose email only. Apple needs a paid membership, and Google a setup of its own.
- A sign-in sheet over the profile, and "Your coins and likes too, on any phone" on the sign-in page.
- Coins that are pushed about while the jar does something else: it looked wrong.
- The dog walking on the map, waking shops, guarding a main shop or sniffing out items: there was no point to it.
- Shops with shutters or asleep on the map: with twenty shops it would be cluttered.
- A drawer with "12 hidden" and a line with "+12 more" under the map: the drawer drew too much attention, and the plus button leaves room for more options.
- A tilted phone with a red button and six groceries on "Go close", with "Two or three shelves at a time" and the shop in a white box: too messy.
- Other coin jar ideas: a still jar, a jar to shake, a shelf of jars to fill.
