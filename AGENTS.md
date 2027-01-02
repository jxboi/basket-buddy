# Basket Buddy

A phone web app for people who do the weekly shop in Singapore. Snap a supermarket receipt and see what the same groceries could have cost at another shop. Basket Buddy is a working name.

## Build status: GO

## Claude and Codex

This file has the rules for both, and there is no `CLAUDE.md`. Never add one: Claude would then stop reading this file.

- **They take turns.** Pull the latest `main` before you start, and never work while the other one does.
- **Hand over through the repo.** Before you stop, push your work and leave `features.json`, `docs/decisions.md`, `docs/for-owner.md` and `docs/hand-over.md` true. Whoever comes next knows only what is there. Half-done work goes on a branch, with its name and what is missing in `docs/for-owner.md`.
- **Skills** are in `.agents/skills/`. `.claude/skills/` only links to them.
- **Helpers** are in `.claude/agents/` for Claude and `.codex/agents/` for Codex. Change both together.

## Read before you work

- `docs/hand-over.md`: where things stand and what is open. Read first.
- `docs/vision.md`: who it is for and what it must never be. Read before planning or adding a feature.
- `docs/design.md`: look, wording and motion. Read before touching anything a user sees.
- `docs/first-slice.md`: scope, behaviour and sample data for the current build. Read before building or testing.
- `docs/backend.md`: the small server that reads real receipts for invited testers. Read before touching `server/`, the camera or anything a tester sees.
- `docs/logic.md`: how the server decides, in drawings and examples. The owner does not read code and checks the logic there. Read before touching `server/`, and change it in the same commit as the logic.
- `docs/mini-games.md`: the games that coins unlock. Read before touching `src/games/` or the coin jar page.
- `docs/mockups/`: pictures of the approved screens. Match them.
- `docs/mockups/play/`: the same screens, working. Open `1-open.html` in a browser and play with them, because dragging, swiping and coins do not show in a picture. Take shapes, colours and timing from these files, but build the app properly: they are fixed at 390×844 and hold no real state.
- `features.json`: what is done and what is next.
- `docs/roadmap.md`: what comes after the first slice. Read when every feature passes or is blocked.
- `docs/decisions.md`: choices already made and why. Read before reopening one.
- `docs/lessons.md`: traps in the browser tests, and what was tried for reading shelves. Read when a test fails for no clear reason, and before touching how shelves are read.

## How work gets done

Three roles, each in a fresh thread or subagent, so nobody grades their own work. Start a new subagent for each role by yourself: this file asks for it, and nobody has to say so again. Give it the feature and these docs, never your own opinion of the work. If you cannot start one, stop after building, leave the feature `failing`, and ask the owner to open a new chat with "Verify the last feature".

1. **Builder** takes the first feature in `features.json` with status `failing` and builds only that. It commits and says how to see it running.
2. **Verifier** uses the `verifier` skill on the running app. Only the verifier changes a feature's status to `passing`.
3. **Judge** uses the `judge` skill once every feature on a screen passes. Its findings go back to the builder.

One builder at a time. Repeat until every feature passes and the judge approves every screen.

Two subagents run on a cheaper model, and both only report. Use `test-runner` to run the automated tests, and `scout`, not a built-in explorer, to search files and read long logs. If they are not there, do it yourself. Building, verifying and judging stay with the three roles. A report from either one never makes a feature `passing` by itself.

Feature descriptions and checks in `features.json` are the contract. If one looks wrong, correct it only to match the vision or design rules, and log the change in `docs/decisions.md`.

## Work without approval

Once the build status is GO, the owner does not want to be asked for approval. Decide, log the choice and reason in `docs/decisions.md`, and keep going. Merge to main once the verifier passes a feature.

- **The docs conflict or leave a gap:** pick the option closest to the vision, log it, continue.
- **Stuck:** after three failed tries at the same check, or three rejections of the same thing by the judge, set the feature's status to `blocked`, add what you tried to `docs/for-owner.md`, and take the next feature.
- **All features pass or are blocked:** take the next item in `docs/roadmap.md`, write its features and checks into `features.json` as `failing`, and continue.
- **The roadmap is finished:** stop and report. Do not invent work to fill the time.

Some things stay outside this build, whatever the reason: spending money, creating accounts, using secrets, collecting real people's receipts or data in any way that `docs/backend.md` does not describe, scraping supermarket sites, promising what coins can buy, publishing the app anywhere but GitHub Pages, and force-pushing or deleting history. When work needs one of these, build as far as sample data allows, note the need in `docs/for-owner.md`, and move on.

A decision belongs to the owner only when a wrong guess would change what the product is or could not be undone. Put it in `docs/for-owner.md`, message the owner once with your recommendation, and carry on with other work while you wait.

## What the owner asked for along the way

- **A mock-up first.** Before a new or changed screen is built, the owner wants to see it, and then says go.
- **Test it yourself.** Do not ask the owner to try what you can try.
- **Plain words.** The owner does not read code. `docs/logic.md` stays true and simple, with no rules that the owner did not choose.

## Keep the repo true

- This repo is public. Never commit secrets, real receipts, collected prices or personal data. The build works without the key and never asks for it.
- When `server/` changed and is verified on `main`, update the owner's Mac Mini if you can reach it, only as `docs/mac-mini.md` says.
- `README.md` always has the commands to run and test the app.
- When the owner corrects something, change the doc that owns that rule, so it is written in one place.
