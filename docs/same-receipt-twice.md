# The same receipt twice

The third item on the roadmap. A receipt earns coins once. Sending it again is fine, and shows the savings again.

## Behaviour

- **What counts as a repeat:** a receipt that already earned its coins. The app has six sample receipts, and each is one receipt however often it is snapped. The eight saved receipts at the start are other visits, so they never count. A photo dropped before its coins were earned does not count either.
- **What the shopper sees:** the same as for any receipt. After the loading screen come the savings, with the shops that are compared now. There is no screen in between and no message.
- **What changes:** only that nothing was earned. There is no jar and no "+23", and the list moves up into that space, as in `14-sent-again.png`. No second receipt in My receipts.
- **After deleting it:** the receipt is read afresh, shows its result and is saved again. It still earns nothing, so there is no jar and no "+23". The phone keeps a small note of which receipt it was, from which shop and how many coins it earned. When only a part of it was on the deleted photo, a photo that shows more earns what was missing. The basket asks about an unclear item again.
- **An unclear item:** the basket does not ask again, and uses the first answer.
- **Trying it again as new:** "Start over" in the test control.
- **Not decided here:** how a real receipt is recognised. See [backend.md](backend.md).
