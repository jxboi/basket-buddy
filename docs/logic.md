# How the server decides

The owner does not read code. He checks the logic here, in drawings and examples, so this page has to be true. It covers real receipts and photos of shelves from invited testers. The rules for everything around it are in [backend.md](backend.md).

## The short version

1. **Snap.** The shopper gets a result unless we can read nothing.
2. **Name.** A short name counts only when two AIs from different companies give the same answer. The owner has to do nothing.
3. **Trust.** A price is recommended only when the shop, the day and the total are right. One that we doubt is kept for history.
4. **Tip.** The same product, cheaper at another shop, with how far it is.
5. **Account.** Six numbers by mail open it, and then the receipts are the same on every phone.
6. **Shelf.** Price labels can be snapped too, without buying anything. Only clear ones count, and each new price brings a coin.

When in doubt, we say nothing. A missing tip costs little, and a wrong one costs trust.

**What this means at the start:** a tip needs the price of the same product at a second shop. The prices that the owner collects by hand give the first ones. They count for 28 days, and after that the receipts and shelves of the testers have to be enough.

Purple is a question, green a good end, yellow a side exit. The examples are folded away.

<details>
<summary>For whoever changes the server</summary>

- Change this page in the same commit as the logic, in words that somebody who does not program understands. No names of files, functions or tables.
- Every numbered row has an automatic test with the same number, such as `A3`. When a row and the code disagree, the row is right until the owner says otherwise.
- "Planned" under a heading becomes "Built" only when the verifier has compared the drawing with the running server, arrow by arrow.
- Keep it this simple. A new rule needs a real receipt that shows why.

</details>

## 1. The whole way of a receipt

Status: Built

The shopper only meets the upper box. Nothing in the lower box asks them anything. Names that we know already are used for their result. A new name can count for it too: the shopper waits at most 5 seconds longer for that, and a name that takes longer counts from the next receipt on.

```mermaid
flowchart TD
  subgraph S[The shopper]
    snap[Snap a receipt] --> read{Can we read<br>anything?}
    read -- No --> again[New photo]
    read -- Yes --> result[See the result]
    result -- Pick another photo --> again
  end
  subgraph B[Behind the scenes]
    name{Do we know<br>the product?}
    name -- No --> wait[Shown as printed]
    name -- Yes --> trust{Can we trust<br>the price?}
    trust -- No --> drop[Kept for history]
    trust -- Yes --> save[Can be recommended]
  end
  result --> name
  classDef ask fill:#EEEDFE,stroke:#534AB7,color:#26215C
  classDef good fill:#EAF3DE,stroke:#3B6D11,color:#173404
  classDef side fill:#FAEEDA,stroke:#854F0B,color:#412402
  class read,name,trust ask
  class result,save good
  class again,wait,drop side
```

<details>
<summary>Examples A1 to A11, tested</summary>

| | What is on the photo | What the shopper sees | Coins |
|---|---|---|---|
| A1 | A receipt that can be read whole | The normal result | Yes |
| A2 | Some lines cannot be read | The result with the other lines | Yes |
| A3 | No address or no day | The normal result | Yes |
| A4 | No shop | The normal result, with "Shop?" as its name | Yes |
| A5 | The end is cut off, with some whole items | The result opens at once with the visible items, comparison count and a choice to pick another photo | One per whole item |
| A6 | Another currency is printed, such as RM, or the shop is abroad | The items, and "I only know Singapore prices". It does not go into the coin jar | No |
| A7 | Only "$", or no currency at all, from a shop in Singapore | The normal result | Yes |
| A8 | The same receipt again, also one that was deleted from the phone | The result again. With no coins this time | No |
| A9 | No paper that lists what was bought with prices, or no item with a name and a price | New photo | No |
| A10 | Any item, even with an unsure name | A picture to recognise it. The price file wins, then the AI’s pick. If both are missing, the phone looks for familiar food and drink names on new and saved receipts. Otherwise it shows a plain packet. The picture decides nothing | Unchanged |
| A11 | An order confirmation or an invoice that lists what was bought with prices | The normal result. A delivery charge and a free gift without a price are not shown as items. The total stays as printed | Yes |

</details>

## 2. What does the short name mean?

Status: Built

```mermaid
flowchart TD
  line["MJ HELLO P/DA.MLK50G<br>at FairPrice"] --> table{In the name table?<br>Same shop, same text}
  table -- Yes --> match[We know the product]
  table -- No --> ai[Two AIs from different companies<br>each work out the full name]
  ai --> same{Same brand, kind and size,<br>and is the size printed?}
  same -- Yes --> match
  same -- No --> out[Left out<br>Shown as printed]
  classDef ask fill:#EEEDFE,stroke:#534AB7,color:#26215C
  classDef good fill:#EAF3DE,stroke:#3B6D11,color:#173404
  classDef side fill:#FAEEDA,stroke:#854F0B,color:#412402
  class table,same ask
  class match good
  class out side
```

The name table, with invented examples:

| Shop | As printed | Product | State |
|---|---|---|---|
| FairPrice | MJ HELLO P/DA.MLK50G | Meiji Hello Panda Milk 50g | Automatic |
| Sheng Siong | MEIJI H.PANDA MILK 50G | Meiji Hello Panda Milk 50g | Automatic |
| FairPrice | UIC N/P DW S/F+RF&KT | | Left out |
| FairPrice | CHN OLD GARLIC200G | China Old Garlic 200g | Approved by the owner |
| FairPrice | PLASTIC BAG | | Skipped by the owner |

- **The second AI never sees what the first one said** when it works out a name, otherwise it would only agree.
- **The same in other words:** the size is compared by a fixed rule, so 1 L is the same as 1000 ml. When only the words differ, such as "White Bread" and "Classic White Bread", the second AI is asked once more whether both are the same product, or one that we know already. Only a clear yes counts.
- **Without a second AI from another company,** no new name counts. It is shown as printed, and asked when there is one.
- **Two AIs can agree and be wrong.** Section 3 catches prices that look odd. The owner has a page where he can undo a name or fix one that was left out. Nothing waits for him, and what he says always wins.
- **Only names from shops that sell groceries** are looked at, and never goods by weight. The "other names" that the owner writes in his price file count at every shop.

**The same product** means the same brand, kind and size. Something similar never counts, because it would promise a saving that is not real.

<details>
<summary>Examples B1 to B12 and C1 to C5, tested</summary>

| | The line | What happens |
|---|---|---|
| B1 | Known at this shop | The product is known, and no AI is asked about its name again |
| B2 | Known, but only at another shop | Asked again, because shops shorten names in their own way |
| B3 | New, and both say Meiji Hello Panda Milk 50g | Known from now on, also for this receipt |
| B4 | New, and one says Milk, the other Choco | Left out |
| B5 | New, and the size is not printed | Left out |
| B6 | New, and one of them does not know | Left out |
| B7 | New, and both agree on a product that we know under another short name | The same product, not a second one |
| B8 | New, and the second AI does not answer in time | Shown as printed, and asked again the next time. If the answer still comes a little later, it counts from the next receipt on |
| B9 | The owner undid or fixed it | His word counts, and no AI changes it |
| B10 | Skipped by the owner | Shown as printed, and never asked again |
| B11 | Left out before, and seen again | Not asked again. The owner can fix it |
| B12 | A known line, but read a little differently this time, such as "M) MELO P/DA.MLK50G" | Like a new one: both AIs are asked. If they agree, it is the same product, and if not, it is left out |

The names in these are known already:

| | Bought | At the other shop | Compared? |
|---|---|---|---|
| C1 | Hello Panda Milk 50g | Hello Panda Milk 50g | Yes |
| C2 | Hello Panda Milk 50g | Hello Panda Choco 50g | No, another kind |
| C3 | Hello Panda Milk 50g | Hello Panda Milk 10 × 21g | No, another size |
| C4 | Garlic 200g of one brand | Garlic 200g of another brand | No, another brand |
| C5 | Carrots by weight | Carrots by weight | No, not yet |

</details>

## 3. Can we trust the price?

Status: Built

This is asked once we know the product. Until then the price waits with its name.

```mermaid
flowchart TD
  p[One item with its price] --> shop{Shop known, and<br>not from abroad?}
  shop -- No --> no[Not kept]
  shop -- Yes --> day{Day on the receipt,<br>at most 28 days ago?}
  day -- Yes --> sum{Do the items add up to<br>the total, within 5 cents?}
  sum -- Yes --> range{A normal price for one?<br>Not under half, not over double}
  range -- Yes --> save[Can be recommended]
  day -- No --> old[Kept for history<br>Never recommended]
  sum -- No --> old
  range -- No --> old
  classDef ask fill:#EEEDFE,stroke:#534AB7,color:#26215C
  classDef good fill:#EAF3DE,stroke:#3B6D11,color:#173404
  classDef side fill:#FAEEDA,stroke:#854F0B,color:#412402
  class shop,day,sum,range ask
  class save good
  class no,old side
```

**For history** means: kept with the reason why we doubt it, and never shown, recommended, or used to check another price. The day stays empty when the receipt has none, next to the day we got it.

<details>
<summary>Examples D1 to D11, tested</summary>

| | The receipt | Can its prices be recommended? |
|---|---|---|
| D1 | Everything is there, and the items add up | Yes |
| D2 | No postal code | Yes, without a place |
| D3 | No shop name | No, and not kept. A postal code does not say which shop it is, because a mall has many |
| D4 | No day | No, only for history |
| D5 | From 29 days ago | No, only for history, under its own day |
| D6 | Cut off, so there is no total | No, only for history |
| D7 | The items miss the total by 6 cents, a line could not be read, or the total has a delivery charge in it | No, only for history |
| D8 | $1.16, and the newest price that we trust at any shop is $2.50 | Not this item, only for history |
| D9 | "2 for $5.00" | Not this item, only for history, because one alone costs more |
| D10 | Another currency, or a shop abroad | No, and not kept |
| D11 | Everything is there, but we do not know the product yet | Once we do |

</details>

## 4. Do we give a tip?

Status: Built

```mermaid
flowchart TD
  i[One item on a receipt] --> name{1. Do we know<br>the product?}
  name -- No --> printed[Shown as printed]
  name -- Yes --> cheap{2. Cheaper at another shop,<br>in the last 28 days?}
  cheap -- No --> none[No tip]
  cheap -- Yes --> know{3. Do we know<br>how far it is?}
  know -- No --> shop["Tip: at Sheng Siong"]
  know -- Yes --> near{4. Within 2 km?}
  near -- Yes --> close["Tip: at Sheng Siong,<br>600 m away"]
  near -- No --> far["Tip with a small tag:<br>Far, 18 km"]
  classDef ask fill:#EEEDFE,stroke:#534AB7,color:#26215C
  classDef good fill:#EAF3DE,stroke:#3B6D11,color:#173404
  classDef side fill:#FAEEDA,stroke:#854F0B,color:#412402
  class name,cheap,know,near ask
  class shop,close good
  class printed,none,far side
```

- **How far** is a straight line between the postal codes of the two shops, in steps of 100 m. The server works it out, never the AI. The app never asks where the shopper is. A postal code in a printed address counts only with "S" or "Singapore" before it. Without that, the tip usually does not say how far.
- **The map service** that knows where a postal code is needs a free account. Until the owner has one, every tip is like E13: the shop, without how far it is.
- **Which one,** when several are cheaper: the cheapest that is not far. A far one only when there is no other.
- **Far ones** come last in the list, in a lighter colour, and are not counted in "All together".
- **FairPrice** says that it charges the same everywhere, so its tips never say how far, and the newest price from any FairPrice counts.
- For every shop with its place, the newest price counts. Another branch of the same chain is not compared.
- **A price from a shelf** names the place in place of how far it is, "at Popular, Bedok Mall". See section 6.

<details>
<summary>Examples E1 to E14, tested</summary>

Today is 28 Dec, and somebody paid $1.16 at a FairPrice with a postal code. Other prices are from 20 Dec, unless it says otherwise.

| | What we know | What the shopper sees |
|---|---|---|
| E1 | Sheng Siong $1.05, 600 m away | $0.11 less at Sheng Siong, 600 m away |
| E2 | Sheng Siong $1.05, 18 km away | $0.11 less at Sheng Siong with "Far, 18 km", not in "All together" |
| E3 | Sheng Siong $1.05, 600 m away, and $0.95, 18 km away | $0.11 less, 600 m away |
| E4 | Sheng Siong $1.05, exactly 2 km away | $0.11 less, 2 km away |
| E5 | Sheng Siong $1.05, 2.1 km away | $0.11 less with "Far, 2.1 km" |
| E6 | Sheng Siong $1.05, no postal code | $0.11 less at Sheng Siong |
| E7 | Sheng Siong $1.05 with a postal code, but none on the shopper's receipt | $0.11 less at Sheng Siong |
| E8 | Paid $1.16 at Giant, and FairPrice $1.05 | $0.11 less at FairPrice |
| E9 | One Sheng Siong: $1.05 on 10 Dec, $1.20 on 20 Dec | No tip, because the newest is not cheaper |
| E10 | Sheng Siong $1.05 on 1 Nov | No tip, because it is old |
| E11 | Sheng Siong $1.05, 600 m away, and Giant $1.00, no postal code | $0.16 less at Giant |
| E12 | Another FairPrice $1.05 | No tip |
| E13 | Sheng Siong $1.05, and the map service does not answer | $0.11 less at Sheng Siong |
| E14 | No other price for anything on the receipt | Every item with what was paid, and "Nothing to compare yet" |

</details>

## 5. Who gets into an account, and what is in it?

Status: Built

Only invited testers can have one, and nobody needs one. There is no password: whoever can read the mail gets in.

```mermaid
flowchart TD
  mail[A tester types their email] --> many{Too many codes<br>in the last hour?}
  many -- Yes --> later[Try again in an hour]
  many -- No --> code[Six numbers come by mail]
  code --> right{The right numbers,<br>within 10 minutes?}
  right -- No --> again[Try again, or<br>ask for a new code]
  right -- Yes --> known{Is there an account<br>with this email?}
  known -- No --> new[A new account,<br>with what is on this phone]
  known -- Yes --> both[What the account has,<br>together with what is on this phone]
  classDef ask fill:#EEEDFE,stroke:#534AB7,color:#26215C
  classDef good fill:#EAF3DE,stroke:#3B6D11,color:#173404
  classDef side fill:#FAEEDA,stroke:#854F0B,color:#412402
  class many,right,known ask
  class new,both good
  class later,again side
```

- **Two phones, one account:** each one sends what changed on it. When both changed something, both changes count. A receipt that is on both counts once, with its coins.
- **When both changed the same thing,** such as the name of one shop, the phone that sends last wins.
- **A receipt deleted on one phone** is gone from the other one too, the next time it opens the app.
- **An empty or broken phone never empties an account.** It gets everything back.

<details>
<summary>Examples F1 to F10, tested</summary>

| | What somebody does | What happens |
|---|---|---|
| F1 | Types the right six numbers, with an email that is new here | They have an account now. Capitals in the email make no difference |
| F2 | The same with an email that has an account | Their receipts, coins, likes, shops, animals and games come back |
| F3 | Types wrong numbers | "That's not it", and they can try again |
| F4 | Types the right numbers after 10 minutes | Too late. They ask for a new code |
| F5 | Types wrong numbers 5 times | That code is worth nothing any more, also with the right numbers. They ask for a new one |
| F6 | Uses the same code a second time | It works only once |
| F7 | Asks for a sixth code in an hour for one email, or an eleventh with one invite | No mail. They try again later |
| F8 | Snaps a receipt on each of two phones, both signed in | Both receipts are on both phones |
| F9 | Signs out on one phone | That phone is empty, the account keeps everything, and the other phone stays signed in |
| F10 | Deletes the account | The email and everything in it are gone from the server. Another phone is signed out the next time it opens the app, and keeps what is on it. The prices stay, and nothing says whose they were |

</details>

## 6. What does a photo of a shelf bring?

Status: Built

A tester can also snap the price labels on a shelf, without buying anything. The photo comes first. While it is read, they type the shop, such as "Popular bookstore at Bedok Mall". It works in every kind of shop. On this page "shelf" always means such a photo.

```mermaid
flowchart TD
  label[One price label,<br>for one piece] --> clear{Every letter and<br>digit clear?}
  clear -- No --> out[Left out]
  clear -- Yes --> name{Does the name fit the label,<br>with the same size and<br>the same numbers?}
  name -- No --> out
  name -- Yes --> twice{On this photo with<br>another price too?}
  twice -- Yes --> out
  twice -- No --> range{A normal price?<br>Not under half, not over double}
  range -- No --> out
  range -- Yes --> new{New or changed<br>at this shop?}
  new -- Yes --> coin[It counts for 28 days,<br>and brings a coin]
  new -- No --> again[It counts for 28 days<br>from today, without a coin]
  classDef ask fill:#EEEDFE,stroke:#534AB7,color:#26215C
  classDef good fill:#EAF3DE,stroke:#3B6D11,color:#173404
  classDef side fill:#FAEEDA,stroke:#854F0B,color:#412402
  class clear,name,twice,range,new ask
  class coin,again good
  class out side
```

- **The answer** lists all accepted items and their shelf prices, with cheaper matches first. It shows the number of items and prices added. When some prices were added, the app marks which ones if the server sent that detail. The answer is gone when it is closed. The photo is no receipt: it is not in My receipts, and puts no shop on the map.
- **The shop** is asked once for each visit. For an hour after it was typed, or after the last shelf that worked, the app takes the same one. After that it asks "Still at Giant, Suntec City?". The prices are saved right before the answer shows. Until then the shop can be changed, and the prices go only to the last one. Without a shop nothing is saved, and what was read is forgotten after an hour. A photo that brings nothing says so at once, also before the shop is typed.
- **The name on the pack** does not count, also not on a photo of one price sign with the product held up to it. In a test the AI read a size on a bottle that nobody can read, and was sure of it.
- **When no label is clear** the app says what would help, one thing at a time: fewer labels, the size, the price, the name, or going closer. Nothing is kept, and there are no coins.
- **One strong AI** reads the photo once and says what each label stands for. There is no second AI as on receipts. In a test, two weaker ones lost most good labels, because they worded the names differently.
- **What is checked without an AI:** the name has to have the size of the label, and every number that is printed there, such as the 5 of "HYD 5", and no other number. So a wrong size or number is left out. A name that the AI is not sure of is left out too. A wrong word that it is sure of, such as another flavour, is not noticed. The owner can take a name back on his page.
- **A count and a total weight can both describe one pack.** A label can say "10S" in the name and "550G" in the corner. Keep both from the label, and compare only with a pack of the same count and total weight. A price per 100 g gives neither the pack price nor the pack weight. A label that says "10 × 550 g" gives the weight of each piece, so it is a different size.
- **Shops of every kind count,** not only those that sell groceries. Something without a printed size is left out, also a pen. So is a name of more than 60 letters. Article numbers, such as SXN-150, and bar codes are no part of a name.
- **A name that was left out** gets another chance each time a shelf shows it, unless the owner said something about it, or the two AIs left it out on a receipt.
- **Numbers of bar codes** are not used. The AI gave long numbers that cannot be read on the labels.
- **There is no total** to check against, as there is on a receipt. That is why only clear labels count, and why a receipt wins over a shelf from the same day or before, when it has another price. So does a price that the owner checked. A receipt does not say in which mall it is, so this goes for every shop of that name.
- **Which prices were added.** The server answers with every accepted product and the price seen on its shelf label, and says which ones count toward “prices added”. An unchanged price or a price overruled by a receipt still appears in that answer and contributes zero to the count.
- **The place** is the mall or the street as it was typed, and every place has its own price. Nobody knows yet how far it is, so the tip names it. FairPrice charges the same everywhere, so the app does not ask for its place. FairPrice Finest and FairPrice Xtra are asked for theirs.
- **The suggestions** while somebody types are their own shops, those where testers have snapped a shelf in the last 28 days, and a list inside the app of common shops, malls, areas and streets in Singapore. Nothing says who was there. The list comes from a free map. That map misses some shops and still has some that closed, so it only decides what stands first. Any other shop or place can be typed.
- **"Popular Bookstore"** is saved as "Popular", because its receipts say so. That way it stays one shop.

<details>
<summary>Examples G1 to G28, tested</summary>

| | What is on the photo | What happens |
|---|---|---|
| G1 | Two clear labels at Giant. The names fit both labels, and the milk is cheaper at Sheng Siong | "2 prices added", 2 coins, and the milk with "at Sheng Siong" |
| G2 | One clear label, and one with a digit that cannot be read | Only the clear one counts |
| G3 | Blurry labels, and none can be read for certain, also when a part of the name can | "I can't read these labels. Go a bit closer". Nothing is kept, and no coins. The same words come when a label is clear and still does not count, as in "2 for $5" without a price for one, an offer that is over, or a price by weight |
| G4 | The name that the AI gives has another size or another number than the label, or no size is printed, as on some crackers | Left out. It can count the next time a shelf shows it, and the owner can fix the name on his page |
| G5 | The same product on two labels, both $5.90 | One price, and one coin |
| G6 | The same product on two labels, $5.90 and $4.90 | Neither counts |
| G7 | "2 for $5", or a price only for members | It does not count, and neither does half of it. If the label also has the normal price for one, that one does: "2 for 4.30, was 2.40 each" is $2.40. A day on such a label is about the price for two, so the $2.40 counts for 28 days. When there is an offer for one as well, the day is about that |
| G8 | $4.90 in place of $5.90 for everybody, until 30 Dec | $4.90 counts up to and on 30 Dec. From 31 Dec it is gone. Without a day on the label it counts for 28 days. When the label has only the $4.90 and a day, the same goes for it |
| G9 | Under half or over double the newest price that we trust at any shop | It does not count, and brings no coin |
| G10 | The same shelf again, 20 days later | "No new prices" and no coins, but what is cheaper shows again. The prices count for another 28 days. Only a price that changed brings a coin |
| G11 | $6.30 on the shelf at Giant, Suntec City, and $6.50 on a receipt from any Giant on the same day | $6.50 counts, whichever came first. A shelf from the day after counts again, until a newer receipt says otherwise |
| G12 | A label with a number, of a bar code or of the shop itself, such as 13210097 at FairPrice | The label counts as if the number were not there. It never says what the product is |
| G13 | 30 new prices | "30 prices added" and 20 coins, the most for one photo |
| G14 | Cheaper at another Giant | No tip. Each Giant keeps its own price, and at other shops the cheaper one is the tip, "at Giant, Suntec City" |
| G15 | Nothing: somebody snaps a receipt, and the cheapest price is from a shelf | "at Popular, Bedok Mall". For FairPrice only "at FairPrice". Never on a receipt from Popular itself, also when it prints "POPULAR" |
| G16 | A name that the owner undoes on his page | The prices that came in through it from shelves are gone too |
| G17 | "Sample Roller Pen 0.7 Red" with no pack size | Left out, unless its name was known already. When no label on the photo has a size: "I need the size too" |
| G18 | "3 DISP SHAVER (4+2)" with "1S" in the corner | Left out. The shop counts the pack as one, but there are six in it, so it cannot be compared with a single one |
| G19 | One sign with "14.50", its name too small to read, and a bottle held up to it that says "Canola Oil 3L" | Left out: "I can't read these labels. Go a bit closer" |
| G20 | The same, and a clear label beside it | The clear label counts |
| G21 | The only amount that was read is the 6 of "SAVE $6" | That is never a price, also not when something costs exactly half: "I can't see the price. Get the price sign in the photo" |
| G22 | A whole wall, with 15 labels or more | The clear ones count. When none is clear: "Too many labels. Get about 10 in the photo" |
| G23 | The size cannot be read, or no label on the photo has one | "I need the size too. Show the size on the label". Not when another label counts |
| G24 | No price label on the photo, or one that misses only its price or its whole name | "I can't see the price. Get the price sign in the photo", or "I can't tell what it is. Show the name on the label" |
| G25 | "THAI SINGHA BEER" on top of a label, and "330ML" in its corner | Both belong together, so it is the 330 ml bottle. A size from a pack behind the label does not count, and neither does one that the AI only knows. When the name and the corner give conflicting sizes: "I need the size too". Nobody notices a size that the AI itself puts into the printed name |
| G26 | "BLUE II P D/RZ 5S+1S" with "6S" in the corner, "PG5 RZR+2S" with "1S", or "HYD 5 S.PRT" with "1S" | The corner says how many: 5 and 1 more are 6, the 2 blades come along with one razor, and "S.PRT" is a short word. So these are a pack of 6 and two single razors. The name has to say a number that comes along after a word and a plus, such as the 2 of the blades. A twin pack such as "120G+120G" is always left out. Counts that do not fit together, such as "VIT C+30S" with "60S", are left out: "I need the size too" |
| G27 | A sample egg label says "10S" in the name and "550G" in the corner | Both count and weight are saved, including when the reader gives them separately. A 10-egg pack of 500 g is compared separately. Conflicting counts or weights and a weight printed only as part of a comparison price are left out |
| G28 | A new price, a changed price, an unchanged price and one overruled by a receipt | The server returns all four observed prices and marks the new and changed ones as added. The total is two |

</details>

## Later, when real receipts ask for it

Left out on purpose, so that this stays easy to check: deals such as "2 for $5", how far the closest FairPrice is, how far a shop with only a mall or a street is, knowing a branch by its name, picking the shop when it is missing, and goods by weight.
