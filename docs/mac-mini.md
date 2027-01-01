# Setting up the Mac Mini

For the owner. The builder keeps this page true and tries every command that does not need the key or the Mac. If the server cannot start, it says in plain words which setting is wrong.

1. **OpenRouter:** make a new key only for this, with a credit limit of $5. In the privacy settings, turn off training on your data, and allow only providers with zero data retention if it offers that.
2. **On the Mac Mini:** install [Bun](https://bun.sh), then get the code:

   ```sh
   git clone https://github.com/jxboi/basket-buddy.git
   cd basket-buddy/server
   bun install
   cp .env.example .env
   mkdir -p data && cp prices.start.csv data/prices.csv
   ```

   The first `git` command may ask to install Apple's command line tools. Say yes, wait until they are installed, and run it again.

3. **Put the key in `server/.env`,** never in a chat or in GitHub. Finder hides files that start with a dot, so open it from the Terminal, in the folder `server`: `open -e .env`. Choose a code for each tester there too: a name and something random that nobody can guess, such as `CODES=mei-3f9a1c07b2de,ben-81d4e6a90c5f`, but not these two. This prints a random part:

   ```sh
   openssl rand -hex 6
   ```

   Every other setting is explained in that file and can stay as it is.
4. **Try it on about 20 real receipts.** Put the photos in a folder outside the repo:

   ```sh
   bun run try ~/receipts
   ```

   It prints what it found, the seconds and the cost for each photo, and keeps nothing. Under each new line it also prints what the second AI makes of the name, and whether both agree. If it says that no provider takes `MODEL` or `NAMES_MODEL` with these privacy settings, set `ZDR=off` in `.env`.

   This only tests the reading. To fill the table of short names, send the same receipts through the app with a code of your own, and look at the names on your page, step 14, if you like. One code can send 20 photos a day.

   Look at the names, sizes and prices. If they are often wrong, try another `MODEL` or `NAMES_MODEL` in `.env` before going on. The two have to come from different companies. An `.env` from before does not have `NAMES_MODEL` and works without it: the server then uses the usual one.
5. **Fill in `data/prices.csv`:** about 50 things people buy often, at three or four shops. It starts with 20 products and no prices. Leave a price empty when you did not check it, and write the day you checked as `2026-12-28` or `28/12/2026`. You can add, rename and remove products and shops. `prices.example.csv` is only for tests: its prices are invented, and the server ignores every line that says `example` in place of a day.
6. **Start it, and let it start by itself:**

   ```sh
   bun run install-service
   ```

   From now on it starts when you log in to the Mac, and again after a crash. After a change in `.env`, run `bun run restart`. After a change in the price file you need nothing: the server reads it again within seconds, and names a line that is wrong in `data/server.log`.
7. **Keep the Mac awake and logged in.** In System Settings:
   - **Energy:** turn on "Prevent automatic sleeping when the display is off" and "Start up automatically after a power failure".
   - **Users & Groups:** choose your user under "Automatically log in as". The server waits for that login after a restart. The Mac only offers this while FileVault is off. Without it, log in yourself after each restart.
8. **Install Tailscale and sign in.** It gives the server a public address. Its own pages disagree on whether the Tailscale app can do that on a Mac, so this uses the version that can, with [Homebrew](https://brew.sh). If the Tailscale app is already on this Mac, do not install a second one: sign in to the app, leave out these three commands, and leave out `sudo` in every command below that has it. If the Terminal does not know `tailscale`, [this page](https://tailscale.com/kb/1080/cli?tab=macos) says how to add it.

   ```sh
   brew install --formula tailscale
   sudo brew services start tailscale
   sudo tailscale up
   ```

   The last one prints a link to sign in or to make a free account. It starts with the Mac, before anybody logs in.

   Then, with the app too, find this Mac on the [Machines page](https://login.tailscale.com/admin/machines) and choose "Disable key expiry" in its menu. Otherwise it has to sign in again after some months, and the server is gone until then.
9. **Make it public:**

   ```sh
   sudo tailscale funnel --bg 3000
   ```

   The first time it may print a link to allow Funnel in the browser. It prints an address that ends in `.ts.net`, and keeps it after a restart. Open it with `/health` at the end, on a phone that is not on your wifi. It should show `{"ok":true}`, and also `"accounts":true` once step 15 is done. A new address can take 10 minutes to work.
10. **Tell the app where the server is:** on GitHub, under [Settings, Secrets and variables, Actions, Variables](https://github.com/jxboi/basket-buddy/settings/variables/actions), add `API_URL` with that address, without `/health`. Then run ["Publish to GitHub Pages"](https://github.com/jxboi/basket-buddy/actions/workflows/pages.yml) again.
11. **Restart the Mac once** and open `/health` again without touching the Mac. If it does not answer, look at step 7.
12. **Send each tester their link:** `https://jxboi.github.io/basket-buddy/?try=THEIR-CODE`

13. **Let tips say how far a shop is.** You can leave this out: tips then only name the shop. Make a free account at [OneMap](https://www.onemap.gov.sg/apidocs/), the map service of the government, with a password that you use nowhere else. Put both in `.env`, then run `bun run restart`:

    ```sh
    ONEMAP_EMAIL=
    ONEMAP_PASSWORD=
    ```

    Only the postal codes of shops are sent there. An `.env` from before does not have these two lines yet, so add them.

14. **Open your page for the short names.** You can leave this out: the names look after themselves, and the page is only there to correct them. Install the Tailscale app on your phone and sign in with the same account. Then, on the Mac Mini:

    ```sh
    sudo tailscale serve --bg --https=8444 3001
    ```

    It prints an address that ends in `:8444`. Open it on your phone and add it to the home screen. Only devices in your own Tailscale account can open it. Never use `funnel` for this one: that would show it to everybody. Check it once with Tailscale switched off on the phone: it must not open.

    When it does not open at all, look at the end of `data/server.log`: it says where the page is, or that port 3001 is in use. Then put another one in `.env`, such as `NAMES_PORT=3101`, run `bun run restart`, and use that number in the command above.

15. **Let testers sign up.** Until you do this nobody sees a word about accounts. The server needs a mailbox that sends the six numbers:

    1. Make a new Gmail account only for this, such as one with the name of the app. Testers see its address, and Gmail sends at most 500 mails a day. Do not use your own mailbox.
    2. In that account turn on [2-Step Verification](https://myaccount.google.com/signinoptions/two-step-verification). Gmail gives app passwords only then.
    3. Make an [app password](https://myaccount.google.com/apppasswords) with the name "Basket Buddy". It has 16 letters and is shown once.
    4. Put both in `server/.env`, never in a chat. An `.env` from before does not have these two lines yet, so add them:

       ```sh
       MAIL_USER=
       MAIL_PASSWORD=
       ```

    5. Run `bun run restart`, and open `/health`. It now says `{"ok":true,"accounts":true}`.
    6. Try it with your own invite link: tap the animal on the opening screen, then the animal at the top, then "Sign in". If no mail comes, look in the spam folder first, and then at the end of `data/server.log`. `EAUTH` there means that the address or the app password is wrong.

    The accounts are in `data/accounts.db`, with the email addresses and receipts of your testers. Treat that folder as private, also in a backup. The mails with the codes stay in the Sent folder of that mailbox until you delete them.

16. **Let testers snap shelves.** Until you do this, nobody but the samples shows "or snap a shelf". Try it first on about five photos of your own, taken close, two or three shelves in each. Put the photos from one shop in a folder outside the repo:

    ```sh
    bun run try --shelf "Popular at Bedok Mall" ~/shelves
    ```

    It prints each label with its price, what both AIs say, the seconds and the cost, and keeps nothing. Compare it with the photos. When the prices are right, add `SHELVES=on` to `.env` and run `bun run restart`. `/health` then also shows `"shelves":true`.

**To get newer code later:** in `basket-buddy/server`, run `git pull && bun install && bun run restart`. Your settings and prices stay.

**When Claude does that:** the owner lets Claude reach this Mac. After a change in `server/` is verified and on `main`, Claude may run the line above and then check that `/health` answers, on the Mac and at its public address. If it does not answer, go back to the commit that ran before, restart, and tell the owner. Nothing else on the Mac is part of this:

- Never open, print, copy or change `.env` or anything in `data/`, apart from the last lines of `data/server.log`. The owner's page for the names is his alone: never open it or approve a name.
- If the folder has changes of its own, leave them and ask the owner.
- Do not send photos to the real reader or run `bun run try`: that costs credit.
- Do not change Tailscale or the settings of the Mac, and delete nothing.

**To stop one tester:** take their code out of `.env` and run `bun run restart`. **To stop everything,** run both. The first closes the public address, and the second stops the server and keeps it from starting again:

```sh
sudo tailscale funnel reset
sudo tailscale serve --https=8444 off
bun run uninstall-service
```

Your settings and prices stay. To start again, repeat `bun run install-service` and step 9.

**Wrong codes:** after 10 of them from one address in an hour, that address gets no answer for the rest of the hour. A tester with a broken link who tried too often only has to wait.
