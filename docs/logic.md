# How the server decides

The owner does not read code. He checks the logic here, in drawings and examples, so this page has to be true. It covers real receipts from invited testers. The rules for everything around it are in [backend.md](backend.md).

**For whoever changes the server:**

- Change this page in the same commit as the logic, in words that somebody who does not program understands. No names of files, functions or tables.
- Every row in a table marked **Tested** has an automatic test with the same number, such as `A3`. When a row and the code disagree, the row is right until the owner says otherwise.
- "Planned" under a heading becomes "Built" only when the verifier has compared the drawing with the running server, arrow by arrow.
- Purple is a question, green a good end, yellow a side exit.

## 1. The whole way of a receipt

Status: Planned

The shopper only meets the upper box. Nothing in the lower box asks them anything or makes them wait.

```mermaid
flowchart TD
  subgraph S[The shopper]
    snap[Snap a receipt] --> read{Can we read it?}
    read -- No --> again[New photo]
    read -- Yes --> result[See the result]
  end
  subgraph B[Behind the scenes]
    name{Sure of the name?}
    name -- No --> wait[Waits for the owner]
    name -- Yes --> trust{Can we trust the price?}
    trust -- No --> drop[Not saved]
    trust -- Yes --> save[Saved for everyone]
  end
  result --> name
  classDef ask fill:#EEEDFE,stroke:#534AB7,color:#26215C
  classDef good fill:#EAF3DE,stroke:#3B6D11,color:#173404
  classDef side fill:#FAEEDA,stroke:#854F0B,color:#412402
  class read,name,trust ask
  class result,save good
  class again,wait,drop side
```

## 2. Can we read it?

Status: Planned

We ask for a new photo only when there is nothing to show. **Tested:**

| | What is on the photo | What the shopper sees | Coins |
|---|---|---|---|
| A1 | A receipt that can be read whole | The normal result | Yes |
| A2 | No address, branch or day | The normal result | Yes |
| A3 | No shop | The normal result, with "Shop?" as its name | Yes |
| A4 | The end is cut off, with some whole items | "Your receipt is cut off. Do you still want to use it?" "Yes" gives the result | Yes |
| A5 | Up to half of the item lines cannot be read | The result with the other lines | Yes |
| A6 | More than half of the item lines cannot be read | New photo: "Oops, this bit is blurry" | No |
| A7 | Prices in another currency, such as ringgit | The items, and "I only know Singapore prices" | No |
| A8 | The same receipt again | The result again | No |
| A9 | No receipt, or no item with a name and a price | New photo | No |

## 3. Which product is it?

Status: Planned

Receipts use short names. This is the way of one line:

```mermaid
flowchart TD
  line["MJ HELLO P/DA.MLK50G<br>FairPrice, $1.16 each"] --> table{1. In the name table?<br>Same shop, same text}
  table -- Yes --> match[Matched<br>Compare prices]
  table -- No --> ai[2. The AI works out<br>brand, kind and size]
  ai --> checks{3. Passes all checks<br>and automatic is on?}
  checks -- Yes --> match
  checks -- No --> wait[Waits for the owner<br>Shown as printed]
  wait -- "The owner says yes or fixes it" --> table
  classDef ask fill:#EEEDFE,stroke:#534AB7,color:#26215C
  classDef good fill:#EAF3DE,stroke:#3B6D11,color:#173404
  classDef side fill:#FAEEDA,stroke:#854F0B,color:#412402
  class table,checks ask
  class match good
  class wait side
```

The name table, with invented examples:

| Shop | As printed | Product | State |
|---|---|---|---|
| FairPrice | MJ HELLO P/DA.MLK50G | Meiji Hello Panda Milk 50g | Approved |
| FairPrice | L PEPERO-ALMOND 32G | Lotte Pepero Almond 32g | Automatic |
| FairPrice | T OKINAWA BRW SGR340 | | Waiting |
| FairPrice | PLASTIC BAG | | Skipped |

**The checks for an automatic yes.** All of them have to pass. **Tested:**

| | Check | Passes | Does not pass |
|---|---|---|---|
| B1 | The AI is asked twice, on its own each time, and gives the same brand, kind and size | Hello Panda Milk 50g, twice | Milk once and Choco once |
| B2 | The size is printed, and is the size of the product | "MLK50G" and 50g | "S/F+RF&KT" has no size |
| B3 | The price is not less than half and not more than double of what we know. With no known price it passes | $1.16, known $1.25 | $6.15, known $1.25 |
| B4 | The AI says itself that it is sure, both times | Sure, sure | Sure, not sure |
| B5 | Automatic is switched on. It starts off | On | Off: everything new waits |

**The same product** means the same brand, kind and size. Something similar never counts, because it would promise a saving that is not real. **Tested,** with the name already known:

| | Bought | At the other shop | Compared? |
|---|---|---|---|
| C1 | Hello Panda Milk 50g | Hello Panda Milk 50g | Yes |
| C2 | Hello Panda Milk 50g | Hello Panda Choco 50g | No, another kind |
| C3 | Hello Panda Milk 50g | Hello Panda Milk 10 × 21g | No, another size |
| C4 | Garlic 200g of one brand | Garlic 200g of another brand | No, another brand |
| C5 | Carrots by weight | Carrots by weight | No, not yet |

## 4. Can we trust the price?

Status: Planned

A price is saved for everyone only when every answer is yes. The shopper has the result already.

```mermaid
flowchart TD
  p[One item with its price] --> shop{Shop known, and<br>Singapore dollars?}
  shop -- Yes --> day{Day on the receipt,<br>at most 28 days ago?}
  day -- Yes --> sum{Do the items add up to<br>the total, within 5 cents?}
  sum -- Yes --> known{Is the name approved?}
  known -- Yes --> range{Not under half and not over<br>double of what we know?}
  range -- Yes --> save[Saved for everyone]
  shop -- No --> no[Not saved]
  day -- No --> no
  sum -- No --> no
  range -- No --> no
  known -- Not yet --> hold[Kept aside, and saved<br>when the owner approves]
  classDef ask fill:#EEEDFE,stroke:#534AB7,color:#26215C
  classDef good fill:#EAF3DE,stroke:#3B6D11,color:#173404
  classDef side fill:#FAEEDA,stroke:#854F0B,color:#412402
  class shop,day,sum,known,range ask
  class save good
  class no,hold side
```

**Tested:**

| | The receipt | Saved? |
|---|---|---|
| D1 | Everything is there, and the items add up | Yes |
| D2 | No branch | Yes, for the chain, with the branch empty |
| D3 | No shop name, but a postal code that we know | Yes, for that branch |
| D4 | No shop at all | No |
| D5 | No day | No |
| D6 | From 29 days ago | No |
| D7 | Cut off, so there is no total | No |
| D8 | The items miss the total by 6 cents | No |
| D9 | One line could not be read, so the rest misses the total | No |
| D10 | $1.16, and we know $2.50 | Not this item |
| D11 | Not in Singapore dollars | No |
| D12 | "2 for 5.00" | Yes, as 2.50 for one |

## 5. Which price do we compare with?

Status: Planned

- What somebody paid is what one costs after its discount: five for $5.80 is $1.16 each.
- For every branch of every other shop we take the newest price that we have. A price without a branch is only used when that shop has none from the last 28 days at a branch that is close enough.
- An older price is marked as old and counts nowhere.
- If another shop is cheaper and close enough, see section 7, the item is on the list of savings, with the cheapest of them.
- Another branch of the same chain is not compared yet.

**Tested:** today is 28 Dec, and somebody paid $1.16 at FairPrice. These prices have no branch unless it says so.

| | What we know | What the shopper sees |
|---|---|---|
| E1 | Sheng Siong $1.05 on 20 Dec | $0.11 less at Sheng Siong |
| E2 | Sheng Siong $1.05 on 10 Dec, $1.20 on 20 Dec | Nothing, because the newest is not cheaper |
| E3 | Sheng Siong $1.05 on 1 Nov | Nothing that counts, because it is old |
| E4 | Sheng Siong $1.05 and Giant $1.00, both on 20 Dec | $0.16 less at Giant |
| E5 | Sheng Siong $1.10 at a branch 600 m away on 18 Dec, $1.00 without a branch on 20 Dec | $0.06 less at Sheng Siong |
| E6 | No other shop | "No other prices yet", when it is so for every item |

## 6. Which branch is it?

Status: Planned

One place can have two branches of the same chain, so the postal code decides.

```mermaid
flowchart TD
  a[Top of the receipt] --> post{Postal code of the shop?}
  post -- Yes --> b[That branch]
  post -- No --> nr{Name or number<br>of the branch?}
  nr -- Yes --> c[The branch with that name]
  nr -- No --> none[Branch stays empty<br>Never guessed]
  classDef ask fill:#EEEDFE,stroke:#534AB7,color:#26215C
  classDef good fill:#EAF3DE,stroke:#3B6D11,color:#173404
  classDef side fill:#FAEEDA,stroke:#854F0B,color:#412402
  class post,nr ask
  class b,c good
  class none side
```

A receipt can print the address of the head office instead. The owner looks for that among his first 20 receipts: then every branch would seem to be the same place.

## 7. Is it close enough?

Status: Planned

The cheapest price helps nobody on the other side of Singapore. So a price has to pass two questions: is it cheaper, and is it close enough? In this invented example the app recommends the second cheapest:

```mermaid
flowchart LR
  you["You shopped here<br>FairPrice, $1.16"] -- 600 m --> near["Sheng Siong, $1.05<br>Recommended"]
  you -- 18 km --> far["Sheng Siong, $0.95<br>Too far"]
  classDef good fill:#EAF3DE,stroke:#3B6D11,color:#173404
  classDef side fill:#FAEEDA,stroke:#854F0B,color:#412402
  class near good
  class far side
```

This is how it decides:

```mermaid
flowchart TD
  c[A cheaper price at another shop] --> where{Do we know where<br>the shopper shopped?}
  where -- No --> name[Recommended<br>with only the name]
  where -- Yes --> same{Does that chain charge<br>the same everywhere?}
  same -- Yes --> own{Do we know a branch<br>of it within 2 km?}
  own -- Yes --> dist[Recommended<br>with how far it is]
  own -- No --> name
  same -- No --> branch{Do we know the branch<br>of this price?}
  branch -- No --> name
  branch -- Yes --> km{Is it within 2 km?}
  km -- Yes --> dist
  km -- No --> no[Not recommended]
  classDef ask fill:#EEEDFE,stroke:#534AB7,color:#26215C
  classDef good fill:#EAF3DE,stroke:#3B6D11,color:#173404
  classDef side fill:#FAEEDA,stroke:#854F0B,color:#412402
  class where,same,own,branch,km ask
  class dist,name good
  class no side
```

- **From where:** the branch on the receipt, never the shopper's phone or home. The app does not ask for a location.
- **How far:** a straight line between the two postal codes, worked out by the server and never by the AI. A walk can be longer.
- **The limit** is 2 km. It is a setting.
- **The same everywhere** is only FairPrice so far. Its own pages say so.

**Tested.** The first seven start from $1.16 paid at a FairPrice whose postal code is known, unless it says otherwise:

| | The cheaper price | What the shopper sees |
|---|---|---|
| F1 | Sheng Siong $1.05, branch 600 m away | $0.11 less at Sheng Siong, 600 m away |
| F2 | Sheng Siong $0.95, branch 18 km away | Nothing |
| F3 | Both of these | $0.11 less at Sheng Siong, 600 m away |
| F4 | Sheng Siong $1.05, branch exactly 2 km away | $0.11 less at Sheng Siong, 2 km away |
| F5 | Sheng Siong $1.05, branch 2.1 km away | Nothing |
| F6 | Sheng Siong $1.05, no branch | $0.11 less at Sheng Siong |
| F7 | Sheng Siong $1.05 with a branch, but no postal code on the shopper's receipt | $0.11 less at Sheng Siong |
| F8 | Paid $1.16 at Giant. FairPrice $1.05, seen 18 km away, and we know a FairPrice 800 m away | $0.11 less at FairPrice, 800 m away |
| F9 | The same, but we know no FairPrice within 2 km | $0.11 less at FairPrice |
| F10 | The map service does not know a postal code, or does not answer | As if that place were not known |
