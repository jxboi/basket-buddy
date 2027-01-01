# Signing in, and your animal

The eighth item on the roadmap, chosen by the owner on 2026-12-27. A shopper can keep their receipts with an account, and choose the animal that stands for them.

The approved screens are `mockups/46-email-only.png`, `22-code.png`, `48-sign-out.png`, `23-my-menu.png`, `24-delete-account.png`, `25-animals.png`, `26-unlock.png` and `27-unlocked.png`. Play with them in `mockups/play/46-email-only.html` and `7-profile.html`. The mock-ups do not share anything with each other. The app does.

## For testers it is real, for everybody else a try-out

- **Invited testers** get a real account on the owner's server. Six numbers come by mail, and their receipts come back on any phone that they sign in on. What is kept is in [backend.md](backend.md), and how it decides in [logic.md](logic.md), section 5. Until the server has a mailbox, no tester sees a word about accounts.
- **Everybody else** has the samples and a try-out. Nothing is sent, the address is not stored, and any six numbers work. Because the app is public, it must say so. The line outside the phone reads "This is a try-out. Nothing is sent, and any six numbers work". On a phone that line is far below, so on the code screen it also stands under "Send it again".
- **"Terms and privacy"** opens a plain page with a back arrow. In the try-out: "This is a try-out. Nothing you do here leaves this phone." For testers it says what is kept, what is never kept or done, and how to delete all of it.

## The sign-in page

- **One page for signing in and signing up,** with email only. A new person gets an account, someone with one gets theirs back. No password.
- **What it says:** the dog with a receipt, "Keep your receipts", "Don't bin it, scan it", "Your email", "Send me a code" and "Terms and privacy". The button is pale and does nothing until the address looks like one. While the keyboard is up, the dog makes room.
- **Then** "Check your email", six boxes and "Send it again", which says "Sent" after a tap. The sixth number signs in. The back arrow goes one step back, and the phone's own back does the same.
- **When:** once, for someone who is not signed in, after "Done" on their first receipt. Never before the first result, because value comes first. After that it only opens from the menu on the profile.
- **The cross** closes it. The app works without an account, and it never asks again by itself.
- **After signing in** the shopper is where they were going. After a first receipt that is the opening screen, and the basket says once "Your receipts are safe now", or "Welcome back!" to somebody who had an account. From the menu it is the tab of the profile where the menu was opened.
- **When something goes wrong,** one short line under the button or the six boxes says so, and nothing is lost: "That's not it. Try again", "That code is too old. Send it again", "Too many tries. Send it again", "That's enough codes for now. Try again in an hour", "I can't send it right now", "I can't check it right now. Try again".

## The menu from your animal

- The shopper's animal is back in the top row of the profile, beside the back arrow, because it now does something. Tap it, and a small glass menu opens under it, like the one from the plus button. It closes the same ways.
- **Signed in:** "Pick your animal", "Sign out" and, in red, "Delete account".
- **Not signed in:** "Pick your animal" and "Sign in".
- **Sign out** asks first, on a sheet: "Sign out?", "Your receipts are safe with mei@example.com", "Sign out" and "Stay". In the try-out the line is "Your receipts come back when you sign in". The account keeps everything, and this phone starts again as for a new shopper. Without internet a tester stays signed in, because the last receipts are only on that phone: "I can't sign you out right now. Your last receipts are only on this phone". Signing in brings it all back. When the phone has new receipts by then, both are kept and each receipt counts once. A receipt that was deleted stays away, and its coins count once too.
- **Delete account** always asks first, with "Delete your account?", "Your receipts, coins and likes are deleted too", "Keep it" as the main button and "Delete" under it. After "Delete" the phone starts again as for a new shopper, also without the notes about deleted receipts, and signing in later brings nothing back. For a tester the account is deleted on the server first. When that fails nothing changes, and it says "I can't delete it right now. Try again later". Apple requires a way to delete an account inside the app.

## The animals

- Six: dog, cat, rabbit, otter, panda and penguin, each with a receipt in its mouth. The drawings are in `mockups/play/7-profile.html`. More can come later.
- **Pick your animal** opens a sheet with all six. The ones the shopper has are in colour, the others are grey with their price. The one in use has a ring.
- **Tap one you have:** it is used at once, on the profile and on the opening screen. The sheet stays open.
- **Tap a grey one:** the sheet grows a little. With enough coins there is a button, "Unlock for 60 coins". Without, it says "80 more coins to go". Nothing is ever unlocked with a single tap.
- **Unlocking** takes the coins, puts the animal in colour with a hop, and uses it. The coin tag stays bright above the sheet, so the shopper sees the number go down.
- **At the coin jar:** the same six animals hang on the line, with [games](mini-games.md) between them. Animals already owned or affordable are in colour. An animal that costs more than the balance turns grey, and its price stays clear. A mint checkmark marks owned animals, and a padlock marks locked animals. Every slip shows the price, "Use" or "In use". Tap a locked animal for the same unlock price or shortfall as on the profile. Tap an owned one to use it. Both places use the same balance and animal.
- **Everybody has the dog.** Prices: cat 60, rabbit 90, otter 120, panda 200, penguin 300.
- **Coins that were spent are gone from the jar** and from every place that shows the total.
- Coins only unlock animals and games in the app. They are never worth money, and the app never says that they are.
- A shopper without an account can unlock animals too.

## At the start

Mei is signed in, has the dog and 120 coins. A new shopper is not signed in and has the dog. "Start over" goes back to that.
