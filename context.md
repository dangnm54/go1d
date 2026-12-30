# go1d: context. Read this first, then build. (Rewritten clean 2026-12-14; reflects app version go1d-v25, repo layout 2026-12-19.)

## What it is
Leo's offline, phone-first web Go (Chinese weiqi) app for solo play, personal use only, installable PWA. Name: go1d (was "go" / "Go Path to 1 Dan"). Live at https://dangnm54.github.io/go1d/ (GitHub Pages, user dangnm54, repo go1d). Test/preview link (Claude artifact, same app): https://claude.ai/artifact/EZKj4KVVdkRn9mR2RdSHiX (slug 6dca249a-d9e9-49bf-a75c-027c4e790910). Copy of this file also lives in the Claude Project "ideas" as go1d/context.md.

## Goal and design principle
- Help Leo reach 1 Dan. Fundamentals (lessons) and puzzles matter most; bots come after.
- BASKETBALL RULE (Leo): he does NOT want to master Go; he wants to train his thinking (big-picture judgment, reading ahead). Include a skill only if he would use it in almost every game; train until fundamentals can be COMBINED; Stage 3-4 emphasise reading and whole-board comparison. No joseki, no fancy tesuji, no add-ons.
- Board sizes: 9x9 and 13x13. MAX 13x13, NEVER 19x19. A game must last about 10 min, 15 max (casual player).
- HARD OFFLINE RULE: after the first load everything must work with no network (service worker, cache-first). New features must never need the network. Only progress sync needs internet and catches up on reconnect.
- Working rules: show any visual change in the Claude artifact first; ship to GitHub only on "ship"/"ship it". WHENEVER Leo says ship: also update this context.md (Mac + Project doc) and other relevant context files in the same turn.

## Stages (4)
1. 20k-15k Rules and local survival. 2. 14k-10k Basic shapes and opening. 3. 9k-5k Direction, attack and defense. 4. 4k-1d Whole-board balance and yose. Each stage: Lessons + Puzzles (Play lives on Home).
- Content: 27 lessons, 83 puzzles (S1 39, S2 10, S3 21, S4 13). Lessons l22 cut and connect, l23 capturing race, l24 stone sacrifice link to YouTube videos (need internet) and got extra text steps from the transcripts in v18.
- Puzzle solver: White always replies with a real move; wrong moves show the refutation. No restriction to "stones near marked stones". Choice puzzles (pick the move) for S2-S4.
- Hand-judged (not engine-proved): direction, reduce/invade, boundary-vs-dame puzzles and lessons, S3-S4 guide tips. If a real game contradicts one, revisit.
- Known gaps: more S3-S4 reading/mixed puzzles; 13x13 lessons and puzzles not built (lessons/puzzles are 9x9 only); more hard tsumego (see Research).

## App features (v25)
- ACCOUNTS: name only, no password; auto-login 'leo'; add/switch/delete from the home account chip; last account deletable (resets to empty leo). Keys go1d.accts, go1d.acct; data keys 'go9p.v1' / 'go9p.game' / 'go9p.guide' get suffix '.'+lowercase name (none for leo). A brand-new device gets a one-time preset for leo (stage 1-2 lessons + stage 2 puzzles done).
- SYNC: GitHub version syncs progress through Supabase (table `progress`, row per lowercase account name, open RLS, publishable key in the app; Claude's shell cannot reach supabase.co, tests mock it). Merge = union of solved/lessons/missed, newer streak, max best, newest guide state and pins. A game in progress is NOT synced. Artifact version syncs through the claude db doc instead. Account delete also deletes the remote row.
- HOME: sections Play and Stages. Play card: "Play with bots", bot-level dropdown (remembered per account, key go1d.bot+suffix), board-size dropdown 9x9/13x13 (key go1d.size+suffix), Play button (tap twice to replace a game in progress), small Resume card when a game exists.
- BOTS (one per stage; Leo picks in the dropdown): Stage 1 Beginner (level 1, plays GoBot level 2: saves atari). Stage 2 Normal (level 3, light MCTS 900 playouts ~0.8 s). Stage 3 Fighting bot (level 4, heavy MCTS 4000 playouts, ~2.6 s cap). Stage 4 Whole-board bot (level 5, heavy MCTS 12000 playouts, ~5.5 s cap, x1.1 on 13x13). Sims: new L3 beat old L3 7/10, new L4 beat old L4 6/6. Real rank is uncalibrated: Stage 2 is NOT dan level, probably kyu beginner range; Leo could beat the old Stage 3 often, so retest after v18. Phones are slower, time caps weaken them. UI freezes while thinking.
- GAMES: Leo is Black, komi 7, area scoring, play on until dead stones are captured then pass; Undo, Restart and Resign (tap twice). Game record {level,size,moves,done,resigned} saved in go9p.game; old saves without size = 9. Move cap 200 (9x9) / 360 (13x13). 13x13 uses setN(n) in engine.js/bot.js/mcts.js; the app calls setSize(9) outside games.
- COACH: under the board. "Coach: what next?" = strongest search (level 5, 6000 playouts, 2.2 s on 9x9 / 3.5 s on 13x13) suggests a move for Black: dashed green ring, win chance, rule-based Think/Do/Avoid text (heuristics: capture, save atari, atari, opening corner, attack weak group, reduce, late game, boundary; not engine-proved), chips that open the matching guide card. "Auto coach" toggle (key go1d.coach+suffix, default off) runs it after each bot move. Coach vs Stage 4 sim (4 games): 3-1, about equal strength.
- MOVE REVIEW (toggle, key go1d.review+suffix, default off): after White replies, the level-5 search (5000 playouts, 2 s / 3 s) compares your move with the best move: verdict Good / Okay / Mistake / Big mistake by win-chance loss. The card also lists "Tips you applied" / "Tips you missed" as guide-card chips (from coachExplain of your move vs the engine's best move; heuristic). The waiting text "Reviewing your move..." resets the card colour to normal. Coach/review chips are `.coach .chip` (width:auto, sized to text; the global .chip is a 42px square, so overrides must reset width/height). "Why?" shows the engine's best White answer to your move vs to the better move, plus the coach text and guide chips. No typed "why" from the player (decided: overkill; trial and error teaches more).
- GUIDE (during a game): stage checkboxes, Focus/Lessons toggle, per-card pin saved per account and synced, one card per idea. Sections: Start of the game (blue), Do (green), Avoid (red), Think (amber); the S1..S4 tag takes the section colour. Think cards are lettered only where the stage is a real sequence (GORDER = stages 1 and 4): S1-a Count liberties, S1-b Two eyes; S4-a Biggest move first (urgent before big), S4-b Sente and gote, S4-c Who is ahead? (periodic check). The order was researched (urgent before big, then sente before gote in the endgame; counting has no fixed slot in sources, placed last by judgment). Stage 3 Think cards stay unlettered: Chase or race?, Ko, Eye beats no eye, Their best move is mine, Cut and connect.
- STAGE 3 VIDEO CARDS (from the three video transcripts, own words): Fill outside liberties first (Do), Sacrifice a stone (Do), Wasted move (Avoid), Eye beats no eye (Think; Leo's insight: in a capturing race 1 eye beats 0 eye), Their best move is mine (Think), Cut and connect (Think; cut for the initiative, not just to capture). GUIDE data = GUIDE array in src/app2.template.html.

## Build, files, release routine
- Source in src/ on the Mac: app2.template.html, engine.js, bot.js (GoBot levels 1-3), mcts.js (GoMC levels 3-5, setN), lessons.json, puzzles_*.json, build2.js (node build2.js inlines everything into dist/index2.html, copied to deploy/index.html). Claude's cloud work copy: /home/claude/go. Test scripts t_*.py (Playwright) and sim2.js (bot-vs-bot).
- ONE Mac folder = the git repo: /Users/dangnm/Documents/doc/code/claude-int/project/go1d/app/ (root: index.html, sw.js, manifest.webmanifest, icons, README.md, context.md; src/: app2.template.html, engine.js, bot.js, mcts.js, lessons.json, puzzles_*.json, build2.js, tsumego.js). The old deploy/ and src/ folders were retired on 2026-12-19: deploy went to claude-int/_to_delete/go1d-cleanup-2026-12-19/, old src (puzzle builders, tsu_* checkers, sims, old tests) to app/archive/old-src/ (do NOT upload archive/ to git). The go1d/context.md in the project folder is only a pointer to this file.
- sw.js `var VERSION = 'go1d-vNN'` MUST be bumped on every upload (latest go1d-v25). To update the live app Leo uploads the changed files from app (usually index.html, sw.js, src/app2.template.html, context.md) to GitHub repo dangnm54/go1d via Add file > Upload files, commits, waits about a minute, opens the app twice. Progress stays (localStorage + Supabase). v24 was uploaded and verified live with Claude in Chrome on 2026-12-19.
- Rebuild: cd src, node build2.js (writes src/dist/index2.html), copy it over ../index.html, bump sw.js. Claude's cloud work copy /home/claude/go (tests t_*.py, backups) is disposable.
- Mac commit routine: copy files to /mnt/user-data/outputs/<dir>/, device_stage_files for fresh mtimes, device_commit_files (stagedPath + expectedMtimeMs), wait ~6 s, md5-check with md5sum in device_bash (cd $HOME/mnt/claude-int/...). Removing files = move to claude-int/_to_delete/ (soul.md rule), never rm.
- Preview: publish_files to the artifact slug above (get_artifact first; Leo also edits it through in-page Claude, so re-read if the version changed).
- Never kept on purpose: localStorage keys 'go9p.*' (renaming would wipe saved progress).

## Research notes (still useful)
- Puzzle sources: sanderland/tsumego (12,640 problems, licence ignored, personal use; only 142 fit 9x9 with one white group; src/tsumego.js verified just 2), gogameguru/go-problems (CC BY-NC-SA, personal use), Yi Kuo (hard, unchecked). Wall-with-holes eye shapes: all unsound, do not retry. Options left: hand-build deeper chase/net puzzles verified by tsumego.js, or proof-number search (big job).
- KataGo 9x9-finetuned net (MIT) exists but is likely too heavy for phones; levels above Stage 4 (dan to semi-pro) are POSTPONED.
- Building blocks seen: Tenuki, BesoGo, Kaya (AGPL), gogogo.

## Open items
- Leo to phone-test v25 (and v24): Move review accuracy and speed, 13x13 speed, bot strength per stage, coach usefulness; tune thresholds and strengths from his feedback.
- 13x13 lessons/puzzles (Leo's plan: after Stage 3 lessons and beating the Normal bot).
- More S3-S4 reading/mixed puzzles; optional progress snapshot to Mac progress/ on request.

## Code cleanup (v19, 2026-12-14)
- No behaviour change. Removed the dead "Play with bots" screen and its code (openBots, playTab, bindPlayTab, newConfirm, #bots); merged the duplicated stone and ghost drawing into one function paintStones(pre, b, prev) in app2.template.html.
- Work folder /home/claude/go: clutter (screenshots, logs, old backups) moved to archive/, nothing deleted; bak21/ holds the pre-cleanup originals (app2.pre_clean.html = v18 source).
- Regression check: snap.py before/after snapshot of home, stages, guide, 9x9 and 13x13 boards was identical; t_13, t_rev, t_tag, t_les, t_acct, t_seed, t_sb, t_next pass. t_sync.py and t_pin.py still look for the removed Play screen and need updating before reuse; t_pwa was not re-verified.
- File stays one self-contained index.html on purpose (offline).

## v20 (2026-12-16)
- Move review shows applied/missed guide tips; waiting text colour fixed; coach/review chips no longer overlap (width was stuck at 42px).

## v21 (2026-12-16)
- Coach/review: Think/Do/Avoid headers, "Better:", "Tips you applied" (green) and "Tips you missed" (red) are coloured; tip bubbles take their guide-section colour (start blue, do green, avoid red, think amber).
- Tip bubble click = guideJump(name): opens the guide in Lessons view on that card (stage ticked, card expanded, scrolled); earlier jump-opened cards close; closing the panel restores the previous view, stage ticks and card states (jumpSnap/jumpOpened). Manual view/stage change while open is kept.
- Guide panel header (title, Close, Focus/Lessons, stage ticks) is sticky (.gtop); only the cards scroll.
- Coach (level 5, 6000 playouts) vs Stage 3 bot (level 4): 7/10 on 9x9; 13x13 not finished (skipped, slow). Retest later if needed: `node sim2.js new5:6000 new4 10 9`.
- v22: guideJump scrolls the opened card to just below the sticky .gtop header (scrollTop offset, not scrollIntoView), because scrollIntoView hid blue/first cards under the header.

## v23 (2026-12-19)
- White (bot) never passes just because it is losing: removed the low-winrate pass in mcts.js and the cands[0].base < -4 pass in bot.js. It passes only when oppPassed and ahead, or no legal move.
- Game history: last 10 finished games (>= 8 moves) in localStorage `go9p.hist`+SUF (local only, not synced, removed with account delete). Record {id,t,level,size,moves,resigned,diff,an,part}.
- Offline analysis (histStep): analyses only Leo's (Black) moves with GoMC level 5 (1500 iters, 700/1200 ms); mistake = win-chance loss >= 6%; phases opening/middle/endgame by move index; progress saved every move so it resumes. Runs automatically when not mid-game (after a game ends, on opening History, on visibilitychange, 2.5 s after load); Screen Wake Lock while running. iOS suspends web pages in the background, so it pauses when Safari is not foreground and resumes from the saved move.
- History screen (home card "History and analysis"): "Focus next" card (avg loss per move, trend, phase table, focus tip, tips missed/applied most), per-game rows (Game n, win green / loss red, bot name, mistakes).
- In-game Bot dropdown (#gBotSel) only before the first move. Game screen compact: Pass/Undo/Restart/Resign row, Coach/Auto coach/Move review row; Move review sits ABOVE Coach, each with divider and section label; "Why?" toggles the explanation without re-running the engine.
- Visual: lighter text weights, unified type scale (12px labels, 14px body, 16px headings), smaller padding. Leo made the final visual edits in the artifact preview via in-page Claude; they were merged back into app2.template.html (source of truth) on 2026-12-19.
- Coach vs Stage 4 sim: coach (new5:6000) beat Stage 3 bot 7/10 on 9x9; vs Stage 4 (new5:12000) not finished, background sims keep dying. Rerun later in the foreground, 1-2 games at a time.
- Stale tests: t_sync.py and t_pin.py still look for the removed Play screen; t_hist.py is new.

## v24 (2026-12-19)
- New mode "Player vs Player" (game.level = 0): last option in the Home and in-game dropdowns; two humans share one phone, Black first; Pass/Undo(one move)/Resign work for the player to move; coach, auto coach and move review rows are hidden. Result text names the colours. History keeps the game (level 0, rb = colour that resigned) and analyses only Black's moves.
- Bot names: "Bot 1 · Beginner", "Bot 2 · Normal", "Bot 3 · Fighting", "Bot 4 · Whole-board" (dropdowns, game title, resume card, history). "Stage" is now used only for the learning stages. Home Play card: heading "Play with bots" removed, mode dropdown text is white.
- Account "leo" can no longer be deleted (no X button, delAcct guard). Other accounts still can.
- Bug fixed during v24: with no saved choice the Home bot dropdown defaulted to Player vs Player (+null = 0); now reads the raw value and defaults to Bot 2.
- Repo layout (2026-12-19): Leo wants ONE git repo = live app + source. Ready folder on the Mac: claude-int/project/go1d/app/ (root: index.html, sw.js, manifest, icons, README.md, context.md; src/: app2.template.html, engine.js, bot.js, mcts.js, lessons.json, puzzles_*.json, build2.js, tsumego.js). Rebuild: cd src, node build2.js, copy src/dist/index2.html to ../index.html, bump sw.js. Keep app in sync on every ship; deploy/ and src/ in the go1d folder are the older working copies.

## v25 (2026-12-30)
- PUZZLE RESET (not lessons): Puzzles tab of each stage has "Reset puzzles in this stage" (shown only when a puzzle in that stage is solved; tap twice to confirm). Clears that stage's solved puzzles and missed list; lessons are never reset. Stored as save.pr[stage] = reset time; solved puzzles older than that are dropped, also when they come back through sync (mergeRemote takes the newest pr and calls applyResets).
- SCENARIO MODE (9x9 only, practice, not saved to History): Home Play card has a "Scenario" button (tap twice to replace a game in progress). It builds a random mid-game position (12-28 moves: 4 random centre moves, then GoBot level 2 for both colours; both sides need >= 6 stones), Black to move, vs the bot chosen in the Home dropdown (Player vs Player falls back to Bot 2). game = {level, size:9, moves, scen:n (start moves), goal:{type, pts, n:10}}. Title shows "Scenario · Bot N · 9x9".
- GOAL: every scenario has one goal, marked with red squares on the stones. atk = capture the marked White group (2-3 liberties, >= 2 stones) within 10 of Leo's moves; def = keep the marked Black group alive for 10 moves. goalEval(game) replays the moves each time (no stored latch). Results: Goal reached; attack after the limit = "Captured, but too slow" (he may keep playing after the limit); "Out of moves" while still uncaptured; Goal missed (defence group captured).
- Controls: Undo stops at the scenario start; Restart returns to the start position (same goal). "New scenario" button inside the goal box (always there; after a move it becomes "Replace?" and needs a second tap; resets when another move is played or the goal type changes). "Goal [Random/Attack/Defense]" line above the Bot line (key go1d.scen+SUF) only sets the NEXT scenario, never touches the current game. Random alternates attack and defence (key go1d.scenlast+SUF).
- Tests: t_preset.py, t_scen*.py (Playwright, mock supabase). Late attack capture path not exercised in tests.
