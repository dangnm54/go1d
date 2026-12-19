# go1d

A small Go (weiqi) trainer that works offline on your phone. It is built to train your thinking (reading ahead and judging the whole board), not to teach every Go trick.

**Play it:** https://dangnm54.github.io/go1d/

## What is inside

Four stages, from 20 kyu to 1 dan. Each stage has lessons, puzzles and a game against a bot.

| Stage | Level | Focus |
|---|---|---|
| 1 | 20k to 15k | Rules and staying alive: liberties, capture, eyes |
| 2 | 14k to 10k | Basic shapes and the opening |
| 3 | 9k to 5k | Direction, attack and defense, ladders, ko |
| 4 | 4k to 1d | Whole-board balance, counting, endgame |

- 27 lessons with step-by-step diagrams (3 are short video links).
- 83 puzzles. Solutions were checked with a Go engine where possible.
- A different bot for each stage, on a 9x9 board.
- A guide next to the board: good shapes, shapes to avoid, and questions to ask before a move.

## Put it on your phone

1. Open the link above in Safari (iPhone) or Chrome (Android) and let it load once with internet.
2. iPhone: tap **Share**, then **Add to Home Screen**. Android: tap the menu, then **Add to Home screen**.
3. Open it from the new icon. It works with no internet after that.

## Good to know

- Progress (puzzles, lessons, guide) is saved on your device only. Clearing the browser's website data erases it.
- The video lessons need internet.
- The Stage 3 and 4 bots think for a few seconds, and the screen pauses while they do.

## Rebuild from the source

The whole app is one file, `index.html`, built from the files in `src/`.

1. Install Node.js (any recent version).
2. In a terminal: `cd src`, then `node build2.js`. This writes `src/dist/index2.html`.
3. Copy `src/dist/index2.html` over `index.html` in the top folder (rename it to `index.html`).
4. Bump the version in `sw.js` (for example `go1d-v23` to `go1d-v24`), then upload `index.html` and `sw.js`.

Edit the app in `src/app2.template.html`, the bots in `src/bot.js` and `src/mcts.js`, the lessons in `src/lessons.json` and the puzzles in `src/puzzles_*.json`. `context.md` holds the project notes and design rules (read it first).

## For the person updating it

When you upload a new `index.html`, also change the version name in `sw.js` (for example `go1d-v9` to `go1d-v10`). Otherwise phones keep showing the old copy.

Made with Claude. Personal, non-commercial project.
