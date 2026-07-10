# CondensedContext

## Context Freshness
Context ID: FRESH-001
Last Verified Commit: 4b30f19266c12bb3e1f998a62d9be7a8276819e8
Current HEAD: 4b30f19266c12bb3e1f998a62d9be7a8276819e8
Generated: 2026-07-10
Status:
- partial
Files requiring verification:
- Initial app scaffold is uncommitted.

## Purpose
Durable, compact memory for agent work in this repository. Keep this file short, current, and useful for future agents.

## Current Focus
Context ID: ACTIVE-001
Confidence: High
- GamesAtHome is a locally hosted web app for at-home game nights with LLM-assisted games that stay fresh.
- Current work: GamesAtHome has six games: Wrong Answers Only, Mystery Object, Text Adventure, Potion Lab, Constellation Stories, and Tilt Rally.

## Handoff
Context ID: HANDOFF-001
Confidence: Medium
- Last known state: Initial auth scaffold plus six game flows are implemented. Wrong Answers Only uses broad kid-friendly real-world topics and answer sets with exactly one false answer internally ranked #1. Answer prompts stress that rank #1 must be the only factually false/winning answer, while ranks #2-#4 must be factually true. Topic selection loads 2-4 questions through staged generation and browser prefetches near the end. Questions have a 60-second timer, selectable lettered A-D answers, a manual reveal button, and reveal the false answer when time expires or when revealed early. Mystery Object asks the model for one familiar kid-friendly secret object and an opening clue, stores the secret server-side in memory, lets players ask up to 20 yes/no questions or guesses, and reveals the object when solved or out of questions; the final public answer now appends the object when the last question is used. Mystery Object prompts ban object-name leaks in opening clues; code replaces revealing clues with a safe category clue. Text Adventure lets players choose a theme, enter adventurer name and character type, then separately requests a short kid-friendly story paragraph and exactly two choices per non-final turn; server keeps adventure state with a turn limit. Potion Lab uses local Three.js, a WebGL cauldron scene, frog companion, expanded ingredient shelf, random ingredient selection, server-validated ingredient ids, and an LLM-generated kid-friendly potion name/effect/reveal; after mixing, players can test a potion and trigger a deterministic frog reaction based on the potion ingredients. Constellation Stories uses local Three.js, a responsive WebGL star field, nearest-star tap selection for 3-7 stars, server-validated star coordinates/theme, and an LLM-generated kid-friendly constellation title/story/message; story generation retries once with a simpler prompt after malformed local-model JSON and then falls back to a local story if both LLM attempts fail. Tilt Rally is a local Three.js motion racing game with server-provided kid-friendly themes, iPad DeviceOrientation steering after permission, keyboard/touch fallback controls, fixed-pool obstacle meshes for iPad-friendly rendering, and client-side race logic. Auth store now uses the repo-root `data/accounts.local.json` path explicitly instead of depending on process cwd. Top nav shows setup/login readiness or `Signed in as <displayName>`, not local account counts. LLM client reports HTTPS-to-HTTP endpoint mismatches as a clear operational 502 and repairs common malformed JSON from small local models. Background startup now installs missing npm runtime dependencies before launch; the server also fails fast with a clear message if Three.js runtime files are absent.
- Next useful step: Playtest Constellation Stories with the local 3B model and tune prompt length/style if stories are repetitive.
- Validation: `npm test`; `node --check` for edited JS; `PORT=5181 npm start`; `curl -I` for `/vendor/three.module.js`; unauthenticated Constellation Stories themes route returns login-required JSON; Playwright desktop/mobile WebGL interaction and pixel checks passed.

## Stable Facts
Context ID: FACTS-001
Confidence: High
- `secrets.local.json` is local-only and must not be committed.
- `MODEL_NAME` is required alongside `LLM_ENDPOINT` in `secrets.local.json`.
- First registered local account becomes `admin`; later accounts become `user`, matching the requested Ollama-style bootstrap behavior.

## Decisions
Context ID: DECISIONS-001
Confidence: Medium
- Keep backend simple with Node built-ins where practical, but use local npm packages when a game needs proven visual/runtime tooling.
- Store local accounts in `data/accounts.local.json`, also ignored by git.
- Use an Ollama-style `/api/chat` JSON call for the first LLM integration.
- Prefer small rolling and staged LLM calls for Wrong Answers Only because the current local model is a 3B Llama 3.2 and may struggle to generate many distinct complete question objects at once. Treat topics as disposable: keep 2-4 playable questions, then pivot if uniqueness drops.

## Known Constraints
Context ID: CONSTRAINTS-001
Confidence: High
- Do not expose secret values in logs or documentation.
- Keep local-only files out of git.

## File Map
Context ID: FILEMAP-001
Confidence: Medium
- `src/server.js`: HTTP server, routing, static assets, session cookie handling.
- `src/config.js`: local secrets parser and config validation.
- `src/authStore.js`: file-backed local account store and password hashing.
- `src/llmClient.js`: Ollama chat client and JSON response parsing.
- `src/mysteryObjectGame.js`: prompts and normalization for Mystery Object setup/answers.
- `src/textAdventureGame.js`: prompts and normalization for Text Adventure starts/turns.
- `src/potionLabGame.js`: ingredient catalog, validation, prompt, and normalization for Potion Lab.
- `src/motionRacerGame.js`: kid-friendly Tilt Rally theme catalog and theme normalization.
- `src/constellationStoriesGame.js`: theme list, star validation, prompt, and normalization for Constellation Stories.
- `src/wrongAnswersGame.js`: prompts and normalization for Wrong Answers Only topics/questions.
- `scripts/start-background.sh`: starts GamesAtHome as a background Node process with configurable log and PID files.
- `public/`: login/register UI.
- `docs/getting-started.md`: setup and usage.

## Validation Memory
Context ID: VALIDATION-001
Confidence: High
- 2026-07-10: `npm test` passed with 2 auth-store tests.
- 2026-07-10: `npm start` booted successfully when allowed to bind port 5177; `/api/status` returned configured, LLM endpoint configured, zero users, and `registrationMode: "first-admin"`.
- 2026-07-10: `curl http://localhost:5177/` served the login/register page.
- 2026-07-10: `npm test` passed with 7 tests covering auth, config, LLM chat URL parsing, JSON extraction, topic normalization, and question normalization.
- 2026-07-10: Updated server booted on `PORT=5178`; `/api/status` returned configured, LLM endpoint configured, model name configured, one local user, and admin present.
- 2026-07-10: `curl -i http://localhost:5178/` served the updated auth/game page.
- 2026-07-10: `npm test` passed with 8 tests after adding TLS mismatch normalization for local LLM endpoints.
- 2026-07-10: `npm test` passed with 11 tests after adding Wrong Answers Only follow-up generation for short/duplicate model responses.
- 2026-07-10: `npm test` passed with 11 tests after changing Wrong Answers Only from upfront 20-question generation to rolling 4-question batches.
- 2026-07-10: `npm test` passed with 13 tests after adding repair for common malformed JSON responses from local models.
- 2026-07-10: `npm test` passed with 19 tests after adding topic pivoting for depleted Wrong Answers Only topics.
- 2026-07-10: `npm test` passed with 19 tests and `node --check public/app.js` passed after adding timer/select/reveal UI; `PORT=5178 npm start`, `/api/status`, and `/` smoke checks passed.
- 2026-07-10: `npm test` passed with 19 tests and `node --check public/app.js` passed after switching to real-topic/one-false-answer prompts and top-nav/full-width game layout; `PORT=5178 npm start`, `/api/status`, and `/` smoke checks passed.
- 2026-07-10: `npm test` passed with 19 tests and `node --check public/app.js` passed after switching answer display to A-D letters, adding manual reveal, and broadening kid-friendly topics; clean `PORT=5178 npm start` served `/api/status`, `/`, and `/app.js`.
- 2026-07-10: `npm test` passed with 19 tests and `node --check public/app.js` passed after tightening false-answer prompts and replacing account-count status with signed-in/readiness copy; clean `PORT=5178 npm start` served `/api/status`, `/`, and `/app.js`.
- 2026-07-10: `npm test` passed with 23 tests and `node --check` passed for `public/app.js`, `src/server.js`, and `src/mysteryObjectGame.js` after adding Mystery Object. Clean `PORT=5178 npm start` served `/api/status`, `/`, `/app.js`, and unauthenticated `/api/games/mystery-object/start` returned login-required JSON.
- 2026-07-10: `npm test` passed with 24 tests and `node --check src/mysteryObjectGame.js` passed after adding Mystery Object clue leak prevention. Clean `PORT=5178 npm start` served `/api/status` and `/`; unauthenticated Mystery Object start still returned login-required JSON.
- 2026-07-10: `npm test` passed with 28 tests and `node --check` passed for `src/textAdventureGame.js`, `src/server.js`, and `public/app.js` after adding Text Adventure. Clean `PORT=5178 npm start` served `/api/status`, `/`, `/app.js`, and unauthenticated `/api/games/text-adventure/start` returned login-required JSON.
- 2026-07-10: `npm test` passed with 28 tests and `node --check` passed for `src/textAdventureGame.js`, `src/server.js`, and `public/app.js` after splitting Text Adventure story and choice generation into separate LLM calls. Clean `PORT=5178 npm start` served `/api/status` and `/`; unauthenticated Text Adventure start returned login-required JSON.
- 2026-07-10: `sh -n scripts/start-background.sh`, `npm test`, and `node --check src/server.js` passed after adding the background starter script and `npm run start:bg`.
- 2026-07-10: `npm test` passed with 32 tests and `node --check` passed for `src/server.js`, `src/potionLabGame.js`, and `public/app.js` after adding Potion Lab. Clean `PORT=5180 npm start` served `/`, `/vendor/three.module.js`, and `/vendor/three.core.js`; unauthenticated Potion Lab ingredient route returned login-required JSON. Playwright Chromium desktop and mobile checks opened Potion Lab with mocked auth/game APIs, captured screenshots to `/tmp/gah-potion-desktop.png` and `/tmp/gah-potion-mobile.png`, and confirmed nonblank WebGL canvas pixels.
- 2026-07-10: `npm test` passed with 37 tests and `node --check` passed for `src/server.js`, `src/constellationStoriesGame.js`, and `public/app.js` after adding Constellation Stories. Clean `PORT=5181 npm start` served `/` and `/vendor/three.module.js`; unauthenticated Constellation Stories themes route returned login-required JSON. Playwright Chromium desktop and mobile checks opened Constellation Stories with mocked auth/story APIs, selected 3 stars, generated a mocked story, captured screenshots to `/tmp/gah-constellation-desktop.png` and `/tmp/gah-constellation-mobile.png`, and confirmed nonblank WebGL canvas pixels.
- 2026-07-10: `npm test` passed with 38 tests and `node --check` passed for `src/mysteryObjectGame.js` and `src/server.js` after making Mystery Object append the secret object to the final history answer when questions run out.
- 2026-07-10: `npm test` passed with 40 tests and `node --check src/constellationStoriesGame.js` passed after making Constellation Stories retry with a simpler prompt and locally fall back when story JSON generation fails.
- 2026-07-10: `sh -n scripts/start-background.sh`, `node --check src/server.js`, and `npm test` passed with 40 tests after binding `AuthStore` to repo-root account storage and making the background script wait for `/api/status` before reporting success. Temporary script smoke test on `PORT=5191` reported healthy startup inside the script; a separate post-command curl could not connect because this tool harness cleans up background children from escalated commands.
- 2026-07-10: `sh -n scripts/start-background.sh`, `node --check src/server.js`, and `npm test` passed with 40 tests after adding missing dependency recovery to the background starter and a fail-fast server dependency check.
- 2026-07-10: `node --check public/app.js`, `node --check src/potionLabGame.js`, and `npm test` passed with 40 tests after adding Potion Lab randomization and frog testing. Playwright Chromium smoke on `PORT=5194` with mocked auth/Potion APIs clicked Potion Lab > Randomize > Mix potion > Test potion and confirmed frog reaction copy plus nonblank WebGL pixels.
- 2026-07-10: `node --check public/app.js`, `node --check src/server.js`, `node --check src/motionRacerGame.js`, and `npm test` passed with 41 tests after adding Tilt Rally. Playwright Chromium smoke on `PORT=5195` with mocked auth/racer APIs clicked Tilt Rally, steered with ArrowRight, confirmed progress advanced to 5%, and confirmed nonblank WebGL pixels.

## Coverage
Context ID: COVERAGE-001
Confidence: Medium
- Files indexed: Initial small repo.
- Coverage notes: Auth role assignment, login verification, required model config, LLM response parsing/repair, topic normalization, single-topic normalization, 2-4 question staged generation, duplicate-question handling, topic pivoting, Mystery Object normalization/public-state hiding, Text Adventure start/continue/end normalization, Potion Lab ingredient/result normalization, Motion Racer theme normalization, and Constellation Stories theme/star/story normalization have unit tests. Potion Lab, Constellation Stories, and Tilt Rally have Playwright-rendered WebGL smoke coverage with mocked APIs. Live model calls are not yet covered by automated tests.

## Changes
| Date | Tags | Change | Files | Commit | Remote |
| --- | --- | --- | --- | --- | --- |
| 2026-07-10 | context,initial | Initialized condensed project memory. | `CondensedContext.md` | Uncommitted | Not-confirmed |
| 2026-07-10 | auth,docs,local-secrets | Added dependency-free Node app with local secrets parsing, local account store, login/register UI, first-account-admin behavior, and setup docs. | `src/`, `public/`, `test/`, `README.md`, `docs/getting-started.md`, `secrets.local.example.json`, `.gitignore` | Uncommitted | Not-confirmed |
| 2026-07-10 | game,llm,wrong-answers-only | Added `MODEL_NAME` config, Ollama JSON client, Wrong Answers Only endpoints, loading/topic/question UI, and tests for normalization. | `src/config.js`, `src/llmClient.js`, `src/wrongAnswersGame.js`, `src/server.js`, `public/`, `test/`, `README.md`, `docs/getting-started.md`, `secrets.local.example.json` | Uncommitted | Not-confirmed |
| 2026-07-10 | llm,diagnostics | Added clearer handling for `ERR_SSL_WRONG_VERSION_NUMBER` when `LLM_ENDPOINT` uses HTTPS against a plain HTTP local model server. | `src/llmClient.js`, `src/server.js`, `test/wrongAnswersGame.test.js`, `docs/getting-started.md` | Uncommitted | Not-confirmed |
| 2026-07-10 | game,llm,retries | Wrong Answers Only question generation now dedupes prompts and makes follow-up model requests until it has at least 20 unique questions or reaches a retry limit. | `src/wrongAnswersGame.js`, `test/wrongAnswersGame.test.js`, `docs/getting-started.md` | Uncommitted | Not-confirmed |
| 2026-07-10 | game,llm,small-model | Changed Wrong Answers Only to request 4 questions at a time and prefetch the next batch on question 3, better suiting the user's 3B Llama 3.2 model. | `src/wrongAnswersGame.js`, `src/server.js`, `public/app.js`, `public/index.html`, `public/styles.css`, `test/wrongAnswersGame.test.js`, `README.md`, `docs/getting-started.md` | Uncommitted | Not-confirmed |
| 2026-07-10 | llm,json-repair | LLM client now repairs common small-model JSON mistakes: code fences, trailing commas, adjacent elements missing commas, and missing closing brackets/braces. | `src/llmClient.js`, `test/wrongAnswersGame.test.js` | Uncommitted | Not-confirmed |
| 2026-07-10 | game,llm,staged-generation | Refactored Wrong Answers Only batches into staged generation: facts/subtopics, one question per fact, separate wrong answers, code validation/dedupe, and targeted regeneration. | `src/wrongAnswersGame.js`, `test/wrongAnswersGame.test.js`, `README.md`, `docs/getting-started.md` | Uncommitted | Not-confirmed |
| 2026-07-10 | game,llm,topic-pivot | Wrong Answers Only now keeps 2-4 playable questions per topic and pivots to a related replacement topic when fewer than 2 unique questions can be generated. | `src/wrongAnswersGame.js`, `public/app.js`, `test/wrongAnswersGame.test.js`, `README.md`, `docs/getting-started.md` | Uncommitted | Not-confirmed |
| 2026-07-10 | game,ui,timer | Added 60-second per-question countdown, selectable answers, and automatic reveal of rank #1 answer when time expires. | `public/app.js`, `public/index.html`, `public/styles.css` | Uncommitted | Not-confirmed |
| 2026-07-10 | game,ui,format | Changed game format to real topics with four plausible answers and exactly one false answer; moved app name/status to top nav and made game surface full-width. | `src/wrongAnswersGame.js`, `public/index.html`, `public/styles.css`, `public/app.js`, `test/wrongAnswersGame.test.js`, `README.md`, `docs/getting-started.md` | Uncommitted | Not-confirmed |
| 2026-07-10 | game,ui,kids | Changed displayed choices from numeric ranks to shuffled A-D letters, added an early reveal button, and tightened prompts/docs toward broad kid-friendly topics. | `src/wrongAnswersGame.js`, `public/index.html`, `public/styles.css`, `public/app.js`, `test/wrongAnswersGame.test.js`, `README.md`, `docs/getting-started.md` | Uncommitted | Not-confirmed |
| 2026-07-10 | game,prompts,ui | Tightened answer-generation prompts so rank #1 is the only factually false/winning answer, added regression assertions, and removed top-nav account-count copy in favor of signed-in/readiness status. | `src/wrongAnswersGame.js`, `public/app.js`, `test/wrongAnswersGame.test.js` | Uncommitted | Not-confirmed |
| 2026-07-10 | game,mystery-object | Added Mystery Object as the second game with server-held secret object, category setup, yes/no question flow, protected API routes, UI, docs, and tests. | `src/mysteryObjectGame.js`, `src/server.js`, `public/index.html`, `public/app.js`, `public/styles.css`, `test/mysteryObjectGame.test.js`, `README.md`, `docs/getting-started.md` | Uncommitted | Not-confirmed |
| 2026-07-10 | game,mystery-object,prompts | Prevented Mystery Object opening clues from revealing the answer by tightening prompts and replacing clue text that contains object-name words. | `src/mysteryObjectGame.js`, `test/mysteryObjectGame.test.js`, `CondensedContext.md` | Uncommitted | Not-confirmed |
| 2026-07-10 | game,text-adventure | Added Text Adventure as the third game with theme/name/character setup, one-paragraph kid-friendly story turns, two choices per turn, protected API routes, UI, docs, and tests. | `src/textAdventureGame.js`, `src/server.js`, `public/index.html`, `public/app.js`, `public/styles.css`, `test/textAdventureGame.test.js`, `README.md`, `docs/getting-started.md` | Uncommitted | Not-confirmed |
| 2026-07-10 | game,text-adventure,llm | Split Text Adventure generation into one JSON request for story text and a second JSON request for choices to reduce local model malformed/internal failures. | `src/textAdventureGame.js`, `test/textAdventureGame.test.js`, `docs/getting-started.md`, `CondensedContext.md` | Uncommitted | Not-confirmed |
| 2026-07-10 | ops,local-run | Added `npm run start:bg` and `scripts/start-background.sh` to run GamesAtHome in the background with output in `logs/games-at-home.log` and PID in `logs/games-at-home.pid`; ignored generated logs. | `scripts/start-background.sh`, `package.json`, `.gitignore`, `README.md`, `docs/getting-started.md`, `CondensedContext.md` | Uncommitted | Not-confirmed |
| 2026-07-10 | game,visual,threejs,potion-lab | Added Potion Lab with local Three.js rendering, ingredient selection, server-side validation, LLM-generated potion reveal, docs, unit tests, and Playwright canvas checks. | `src/potionLabGame.js`, `src/server.js`, `public/index.html`, `public/app.js`, `public/styles.css`, `test/potionLabGame.test.js`, `package.json`, `package-lock.json`, `README.md`, `docs/getting-started.md`, `CondensedContext.md` | Uncommitted | Not-confirmed |
| 2026-07-10 | game,visual,threejs,constellation-stories | Added Constellation Stories with interactive Three.js star selection, responsive mobile framing, nearest-star taps, LLM-generated constellation stories, docs, unit tests, and Playwright desktop/mobile canvas checks. Story generation now retries with a simpler prompt and locally falls back after recoverable malformed-JSON LLM failures. | `src/constellationStoriesGame.js`, `src/server.js`, `public/index.html`, `public/app.js`, `public/styles.css`, `test/constellationStoriesGame.test.js`, `README.md`, `docs/getting-started.md`, `CondensedContext.md` | Uncommitted | Not-confirmed |
| 2026-07-10 | game,mystery-object,reveal | Mystery Object now appends the secret object to the final public answer when players use their last question, making the reveal visible in history and result state. | `src/mysteryObjectGame.js`, `src/server.js`, `test/mysteryObjectGame.test.js`, `CondensedContext.md` | Uncommitted | Not-confirmed |
| 2026-07-10 | ops,auth,background | Fixed background-start login reliability by using repo-root account storage regardless of cwd and adding `/api/status` health checks before `start-background.sh` reports success or treats an existing PID as healthy. | `src/server.js`, `scripts/start-background.sh`, `CondensedContext.md` | Uncommitted | Not-confirmed |
| 2026-07-10 | ops,deps,background | Fixed login buttons appearing dead after script startup with missing npm packages by auto-installing missing runtime dependencies in `start-background.sh` and failing fast with a clear server error if Three.js files are absent. | `src/server.js`, `scripts/start-background.sh`, `README.md`, `docs/getting-started.md`, `CondensedContext.md` | Uncommitted | Not-confirmed |
| 2026-07-10 | game,visual,threejs,potion-lab | Expanded Potion Lab with more ingredients, a Randomize control, a Three.js frog companion, and deterministic Test potion reactions after a successful mix. | `src/potionLabGame.js`, `public/index.html`, `public/app.js`, `public/styles.css`, `test/potionLabGame.test.js`, `README.md`, `docs/getting-started.md`, `CondensedContext.md` | Uncommitted | Not-confirmed |
| 2026-07-10 | game,visual,threejs,motion,racing | Added Tilt Rally with Three.js racing, iPad DeviceOrientation steering, keyboard/touch fallback controls, server-provided kid-friendly themes, docs, tests, and Playwright WebGL smoke validation. | `src/motionRacerGame.js`, `src/server.js`, `public/index.html`, `public/app.js`, `public/styles.css`, `test/motionRacerGame.test.js`, `README.md`, `docs/getting-started.md`, `CondensedContext.md` | Uncommitted | Not-confirmed |

## Archived History
- None yet.

## Open Threads
Context ID: OPEN-001
Confidence: Medium
- Real model quality is unvalidated; prompts may need tuning after browser playtesting.
- User's local `LLM_ENDPOINT` protocol was observed as `https:`; if their model server is plain HTTP, local secret should be changed to `http:`.
- Consider a provider abstraction if the project moves beyond Ollama-compatible local endpoints.
