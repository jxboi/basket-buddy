# Hand-over

Where things stand, for whoever comes next. Written on 2 January 2027, when the work went from Claude to Codex. The rules are in [AGENTS.md](../AGENTS.md), not here. Keep this page short and true, and take out what is settled.

## Where things stand

- Every feature in `features.json` passes, and everything on the [roadmap](roadmap.md) is built.
- All finished work is on `main`. The branches that are left on GitHub are old: their work was merged, mostly as one squashed commit, so Git may still call them unmerged. There is nothing to rescue from them.
- The app on GitHub Pages publishes itself after every push to `main`, in one or two minutes. That run has the unit and server tests, but not the browser tests. Pull requests run no tests at all, so run everything before a merge. The commands are in the [README](../README.md#test-it).
- The shelf count-and-weight fix passed 205 server tests, 200 app tests and 389 browser tests. Five browser tests were skipped. The verifier also checked the fix in the running app at both phone sizes with sample labels.
- The server on the owner's Mac Mini does not update itself. The steps and limits are at the end of [mac-mini.md](mac-mini.md), under "To get newer code later". Most important: never open, copy or change `.env` or anything in `data/`, apart from reading the last lines of `data/server.log`.

## Still open

- **The live server.** The last recorded Mac Mini version is `54e227e` (one stronger AI for shelves), and `/health` was fine on 2 January 2027. The commit before it was `2e7195b`, in case it has to go back.
- **Shelf labels with a count and a weight.** The fix is on `main` and awaits the Mac Mini update. The owner approved this update for Codex. The Mac was reachable over Tailscale and the public health check passed, but SSH rejected the login from the MacBook. The reported egg photo has not been run against the updated live reader. See [the agreed rule](shelf-count-and-weight-fix.md).
- **Shelf retry animation.** In the existing app, retrying after “I need the size too” can briefly show “I can’t read it right now” before the shop prompt. The judge reproduced it at both phone sizes with a fake server. The label fix changes no screens.
- **Files that exist only on the Mac.** In `docs/` there, and not in Git: `delete-a-receipt-visual.html`, `rename-a-shop-visual.html`, `shelf-photos-fail-design.md`, `simplify-snap-a-shelf-design.md`, `simplify-snap-a-shelf-visual.html`, `snap-a-shelf-design.md` and `snap-a-shelf-visual.html`. They are plans and drawings of things that are built by now. Do not add files with these names to the repo: the next `git pull` on the Mac would stop. Do not delete them either.
- **Testers cannot sign in yet.** The owner first has to connect a mailbox, step 15 in [mac-mini.md](mac-mini.md).
- **Not confirmed on a real iPhone:** the newest way to snap a shelf, with the phone's own menu for the camera and the photos, and the shop asked while the photo is read.
- **The stronger AI for shelves was tried on two photos only.** What it got wrong is in [lessons.md](lessons.md#reading-shelves).
- **Not answered by the owner:** whether the verifier and the judge may run on a cheaper model. Until then they stay as they are.
- Everything else that waits for the owner is in [for-owner.md](for-owner.md).

## Good to know

- [lessons.md](lessons.md) has what went wrong before in browser tests and in reading shelves. Look there when a test fails for no clear reason.
- Real photos can only be tried on the Mac Mini, with `bun run try`, and each run costs the owner money. Ask first. Everything else works with the fake reader.
- The owner also pushes straight to `main` now and then, so look at the newest commits before you start.
