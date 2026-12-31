# Signing in, and your animal

The eighth item on the roadmap, chosen by the owner on 2026-12-27. A shopper can keep their receipts with an account, and choose the animal that stands for them.

The approved screens are `mockups/20-sign-in.png`, `21-email.png`, `22-code.png`, `23-my-menu.png`, `24-delete-account.png`, `25-animals.png`, `26-unlock.png` and `27-unlocked.png`. Play with them in `mockups/play/20-sign-in.html`, `21-email.html` and `7-profile.html`. The mock-ups do not share anything with each other. The app does.

## Only a try-out for now

There are no real accounts in this build: no server, no Apple or Google, no email, no one-time code and no data that leaves the device. The screens work on this device alone.

- "Continue with Apple" and "Continue with Google" sign in at once. No real sign-in window opens, and the buttons carry no logos.
- The email is never sent and never stored, not on the device either. Any address that looks like one works, and so do any six numbers.
- Because the app is public, it must say so. On the sign-in screens the line outside the phone reads "This is a try-out. Nothing is sent, and any six numbers work". On a phone that line is far below, so on the code screen it also stands under "Send it again".
- "Terms and privacy" opens a plain page with a back arrow: "This is a try-out. Nothing you do here leaves this phone."

Real accounts need a server, people's data and the owner's decision. They are in [for-owner.md](for-owner.md).

## The sign-in page

- **One page for signing in and signing up.** A new person gets an account, someone with one gets theirs back. No password.
- **What it says:** the dog with a receipt, "Keep your receipts", "Don't bin it, scan it", three equal buttons and "Terms and privacy".
- **When:** once, for someone who is not signed in, after "Done" on their first receipt. Never before the first result, because value comes first. After that it only opens from the menu on the profile.
- **The cross** closes it. The app works without an account, and it never asks again by itself.
- **After signing in** the shopper is where they were going: the opening screen after a first receipt, the profile when they came from its menu.
- **With email:** "Your email" and "Send me a code". The button is pale and does nothing until the address looks like one. Then "Check your email", six boxes and "Send it again", which says "Sent" after a tap. The sixth number signs in. The back arrow goes one step back, and the phone's own back does the same.

## The menu from your animal

- The shopper's animal is back in the top row of the profile, beside the back arrow, because it now does something. Tap it, and a small glass menu opens under it, like the one from the plus button. It closes the same ways.
- **Signed in:** "Pick your animal", "Sign out" and, in red, "Delete account".
- **Not signed in:** "Pick your animal" and "Sign in".
- **Sign out:** the account keeps everything, and this phone starts again as for a new shopper. Signing in brings it all back. When the phone has new receipts by then, both are kept and each receipt counts once. A receipt that was deleted stays away, and its coins count once too.
- **Delete account** always asks first, with "Delete your account?", "Your receipts, coins and likes are deleted too", "Keep it" as the main button and "Delete" under it. After "Delete" the phone starts again as for a new shopper, also without the notes about deleted receipts, and signing in later brings nothing back. Apple requires a way to delete an account inside the app.

## The animals

- Six: dog, cat, rabbit, otter, panda and penguin, each with a receipt in its mouth. The drawings are in `mockups/play/7-profile.html`. More can come later.
- **Pick your animal** opens a sheet with all six. The ones the shopper has are in colour, the others are grey with their price. The one in use has a ring.
- **Tap one you have:** it is used at once, on the profile and on the opening screen. The sheet stays open.
- **Tap a grey one:** the sheet grows a little. With enough coins there is a button, "Unlock for 60 coins". Without, it says "80 more coins to go". Nothing is ever unlocked with a single tap.
- **Unlocking** takes the coins, puts the animal in colour with a hop, and uses it. The coin tag stays bright above the sheet, so the shopper sees the number go down.
- **At the coin jar:** the same six animals hang on the line. Animals already owned or affordable are in colour. An animal that costs more than the balance turns grey, and its price stays clear. A mint checkmark marks owned animals, and a padlock marks locked animals. Every slip shows the price, "Use" or "In use". Tap a locked animal for the same unlock price or shortfall as on the profile. Tap an owned one to use it. Both places use the same balance and animal.
- **Everybody has the dog.** Prices: cat 60, rabbit 90, otter 120, panda 200, penguin 300.
- **Coins that were spent are gone from the jar** and from every place that shows the total.
- Coins only unlock animals in the app. They are never worth money, and the app never says that they are.
- A shopper without an account can unlock animals too.

## At the start

Mei is signed in, has the dog and 120 coins. A new shopper is not signed in and has the dog. "Start over" goes back to that.
