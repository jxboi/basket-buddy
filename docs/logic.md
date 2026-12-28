# How the server decides

The owner does not read code. He checks the logic here, in drawings and examples, so this page has to be true. It covers real receipts from invited testers. The rules for everything around it are in [backend.md](backend.md).

## The short version

1. **Snap.** The shopper gets a result unless we can read nothing.
2. **Name.** A short name counts only when it is approved. New ones wait for the owner.
3. **Same product.** Same brand, kind and size, or we do not compare.
4. **Trust.** A price is recommended only when the shop, the day and the total are right. One that we doubt is kept for history.
5. **Recommend.** The cheapest shop that is close enough, with a price from the last 28 days.

When in doubt, we say nothing. A missing tip costs little, and a wrong one costs trust.

**What this means at the start:**

- The name table is empty at first, so the first receipts compare almost nothing. The owner fills it by sending his own receipts through the app and approving the names, before he invites testers.
- Prices collected by hand count for 28 days too. After that they need another look.
- "All together" adds up the cheapest shop for each item, so it can need several trips.

Each part below has a drawing. The examples are folded away.

<details>
<summary>For whoever changes the server</summary>

- Change this page in the same commit as the logic, in words that somebody who does not program understands. No names of files, functions or tables.
- Every numbered row has an automatic test with the same number, such as `A3`. When a row and the code disagree, the row is right until the owner says otherwise.
- "Planned" under a heading becomes "Built" only when the verifier has compared the drawing with the running server, arrow by arrow.
- Purple is a question, green a good end, yellow a side exit.

</details>

## 1. The whole way of a receipt

Status: Planned

The shopper only meets the upper box. Nothing in the lower box asks them anything or makes them wait. Names that are approved already are used for their result.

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

## 2. Can we read it?

Status: Planned

We ask for a new photo only when there is nothing to show.

<details>
<summary>Examples A1 to A10, tested</summary>

| | What is on the photo | What the shopper sees | Coins |
|---|---|---|---|
| A1 | A receipt that can be read whole | The normal result | Yes |
| A2 | No address, branch or day | The normal result | Yes |
| A3 | No shop | The normal result, with "Shop?" as its name | Yes |
| A4 | The end is cut off, with some whole items | "Your receipt is cut off. Do you still want to use it?" "Yes" gives the result | Yes |
| A5 | Up to half of the item lines cannot be read | The result with the other lines | Yes |
| A6 | More than half of the item lines cannot be read | New photo: "Oops, this bit is blurry" | No |
| A7 | Another currency is printed, such as RM, or the shop is abroad | The items, and "I only know Singapore prices" | No |
| A8 | The same receipt again | The result again | No |
| A9 | No receipt, or no item with a name and a price | New photo | No |
| A10 | Only "$", or no currency at all, from a shop in Singapore | The normal result | Yes |

</details>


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

**An automatic yes** needs all of this: the AI says the same twice, the size is printed, the price makes sense, and the AI is sure.

<details>
<summary>Checks B1 to B5, tested</summary>

| | Check | Passes | Does not pass |
|---|---|---|---|
| B1 | The AI is asked twice, on its own each time, and gives the same brand, kind and size | Hello Panda Milk 50g, twice | Milk once and Choco once |
| B2 | The size is printed, and is the size of the product | "MLK50G" and 50g | "S/F+RF&KT" has no size |
| B3 | The price is not less than half and not more than double of what we know. With no known price it passes | $1.16, known $1.25 | $6.15, known $1.25 |
| B4 | The AI says itself that it is sure, both times | Sure, sure | Sure, not sure |
| B5 | Automatic is switched on. It starts off | On | Off: everything new waits |

</details>


**The same product** means the same brand, kind and size. Something similar never counts, because it would promise a saving that is not real.

<details>
<summary>Examples C1 to C5, tested</summary>

The names are already known.

| | Bought | At the other shop | Compared? |
|---|---|---|---|
| C1 | Hello Panda Milk 50g | Hello Panda Milk 50g | Yes |
| C2 | Hello Panda Milk 50g | Hello Panda Choco 50g | No, another kind |
| C3 | Hello Panda Milk 50g | Hello Panda Milk 10 × 21g | No, another size |
| C4 | Garlic 200g of one brand | Garlic 200g of another brand | No, another brand |
| C5 | Carrots by weight | Carrots by weight | No, not yet |

</details>


## 4. Can we trust the price?

Status: Planned

A price can be recommended only when every answer is yes. The shopper has the result already.

**For history** means: kept with the reason why we doubt it, and never shown, recommended, or used to check another price. The day stays empty when the receipt has none, next to the day we got it.

```mermaid
flowchart TD
  p[One item with its price] --> shop{Shop known, and<br>not from abroad?}
  shop -- Yes --> day{Day on the receipt,<br>at most 28 days ago?}
  day -- Yes --> sum{Do the items add up to<br>the total, within 5 cents?}
  sum -- Yes --> known{Is the name approved?}
  known -- Yes --> range{Not under half and not over<br>double of what we know?}
  range -- Yes --> save[Can be recommended]
  shop -- No --> no[Not kept]
  day -- No --> old[Kept for history<br>Never recommended]
  sum -- No --> old
  range -- No --> old
  known -- Not yet --> hold[Kept aside until<br>the owner approves]
  classDef ask fill:#EEEDFE,stroke:#534AB7,color:#26215C
  classDef good fill:#EAF3DE,stroke:#3B6D11,color:#173404
  classDef side fill:#FAEEDA,stroke:#854F0B,color:#412402
  class shop,day,sum,known,range ask
  class save good
  class no,old,hold side
```

<details>
<summary>Examples D1 to D13, tested</summary>

| | The receipt | Can its prices be recommended? |
|---|---|---|
| D1 | Everything is there, and the items add up | Yes |
| D2 | No branch | Yes, for the chain, with the branch empty |
| D3 | No shop name, but a postal code that we know | No, and not kept, because a mall has many shops with the same postal code |
| D4 | No shop name and no postal code | No, and not kept |
| D5 | No day | No, only for history |
| D6 | From 29 days ago | No, only for history, under its own day |
| D7 | Cut off, so there is no total | No, only for history |
| D8 | The items miss the total by 6 cents | No, only for history |
| D9 | One line could not be read, so the rest misses the total | No, only for history |
| D10 | $1.16, and we know $2.50 | Not this item, only for history |
| D11 | Another currency, or a shop abroad | No, and not kept |
| D12 | "2 for 5.00" | Yes, but only as a deal for two |
| D13 | Everything is there, but the name still waits for the owner | Later, when he approves it |

</details>


## 5. Which price do we compare with?

Status: Planned

- What somebody paid is what one costs after its discount: five at $1.16 are $1.16 each.
- **A deal such as "2 for $2.00" is not the price of one.** It is kept as a deal, and only recommended to somebody who bought two, or four. The newest price of one and the newest deal are kept side by side.
- For every branch of every other shop we take the newest price that we have. A price without a branch is only used when that shop has none from the last 28 days at a branch that is close enough.
- An older price is marked as old and counts nowhere.
- If another shop is cheaper and close enough, see section 7, the item is on the list of savings, with the cheapest of them.
- Another branch of the same chain is not compared yet.

<details>
<summary>Examples E1 to E8, tested</summary>

Today is 28 Dec, and somebody paid $1.16 at FairPrice. These prices have no branch unless it says so.

| | What we know | What the shopper sees |
|---|---|---|
| E1 | Sheng Siong $1.05 on 20 Dec | $0.11 less at Sheng Siong |
| E2 | Sheng Siong $1.05 on 10 Dec, $1.20 on 20 Dec | Nothing, because the newest is not cheaper |
| E3 | Sheng Siong $1.05 on 1 Nov | Nothing that counts, because it is old |
| E4 | Sheng Siong $1.05 and Giant $1.00, both on 20 Dec | $0.16 less at Giant |
| E5 | Sheng Siong $1.10 at a branch 600 m away on 18 Dec, $1.00 without a branch on 20 Dec | $0.06 less at Sheng Siong |
| E6 | Sheng Siong "2 for $2.00" on 20 Dec, and the shopper bought one | Nothing |
| E7 | The same, and the shopper bought two at $1.16 | $0.32 less at Sheng Siong, for both |
| E8 | No other shop | "No other prices yet", when it is so for every item |

</details>


## 6. Which branch is it?

Status: Planned

One town can have several branches of the same chain, so the postal code decides, together with the name of the shop. The postal code alone is not enough: a mall has many shops with the same one.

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

<details>
<summary>Examples F1 to F10, tested</summary>

F1 to F7 start from $1.16 paid at a FairPrice whose postal code is known, unless it says otherwise.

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

</details>

