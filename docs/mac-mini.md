# Setting up the Mac Mini

For the owner. The builder keeps this page true and tries every command that does not need the key or the Mac. If the server cannot start, it says in plain words which setting is wrong.

1. **OpenRouter:** make a new key only for this, with a credit limit of $5. In the privacy settings, turn off training on your data, and allow only providers with zero data retention if it offers that.
2. **On the Mac Mini:** install [Bun](https://bun.sh), then get the code:

   ```sh
   git clone https://github.com/jxboi/basket-buddy.git
   cd basket-buddy/server
   bun install
   cp .env.example .env
   mkdir -p data && cp prices.example.csv data/prices.csv
   ```

3. **Put the key in `server/.env`,** never in a chat or in GitHub. Choose a code for each tester there too, such as `CODES=mei-4821,ben-7730`. Every other setting is explained in that file and can stay as it is.
4. **Try it on about 20 real receipts.** Put the photos in a folder outside the repo:

   ```sh
   bun run try ~/receipts
   ```

   It prints what it found, the seconds and the cost for each photo, and keeps nothing. If it says that no provider takes the model with these privacy settings, set `ZDR=off` in `.env`.

   Look at the names, sizes and prices. If they are often wrong, try another `MODEL` in `.env` before going on.
5. **Fill in `data/prices.csv`:** about 50 things people buy often, at three or four shops. The prices in it now are invented. The server ignores a line until you change its prices or its day, so nobody ever sees them as real. Write the day as `2026-12-28` or `28/12/2026`. The server reads the file again by itself, and names a line that is wrong in `data/server.log`.
6. **Start it, also after a restart:**

   ```sh
   bun run install-service
   ```

   It starts when you log in, and again after a crash. After a change in `.env`, run `bun run restart`.

7. **Make it public:**

   ```sh
   tailscale funnel --bg 3000
   ```

   The first time it may ask you to allow Funnel in the browser. It prints an address that ends in `.ts.net`. Open it with `/health` at the end, on a phone that is not on your wifi.
8. **Tell the app where the server is:** on GitHub, under Settings, Secrets and variables, Actions, Variables, add `API_URL` with that address. Then run "Publish to GitHub Pages" again.
9. **Restart the Mac once** and open `/health` again. If it does not answer, Tailscale probably waits for somebody to log in: let the Mac log in by itself.
10. **Send each tester their link:** `https://jxboi.github.io/basket-buddy/?try=THEIR-CODE`

**To stop everything:** `tailscale funnel reset`. **To stop one tester:** take their code out of `.env` and run `bun run restart`.
