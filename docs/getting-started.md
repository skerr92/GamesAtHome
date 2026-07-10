# Getting Started

GamesAtHome is designed to run locally on a home computer or laptop. It keeps local secrets and local accounts out of git.

## Requirements

- Node.js 22 or newer
- A local or reachable LLM endpoint

## Configure Local Secrets

Create `secrets.local.json` in the repository root:

```json
{
  "LLM_ENDPOINT": "http://localhost:11434",
  "MODEL_NAME": "llama3.1",
  "PORT": 5177,
  "SESSION_SECRET": "replace-this-with-at-least-24-random-characters"
}
```

`LLM_ENDPOINT` and `MODEL_NAME` are required. `PORT` and `SESSION_SECRET` are optional, but setting `SESSION_SECRET` keeps sessions valid after restarting the server.

Most local model servers, including Ollama's default setup, use plain `http://` rather than `https://`. If you see an SSL error such as `wrong version number`, change `LLM_ENDPOINT` from `https://...` to `http://...`.

You can temporarily override the port without editing secrets:

```sh
PORT=5178 npm start
```

`secrets.local.json` is ignored by git. Do not commit it.

## Run The App

Install dependencies first:

```sh
npm install
```

```sh
npm start
```

Then open:

```text
http://localhost:5177
```

To run GamesAtHome as a background process and write output to a logfile:

```sh
npm run start:bg
```

If the Three.js runtime package is missing, the background starter runs `npm install` before launching the app.

By default this writes to:

```text
logs/games-at-home.log
```

It also writes the process id to:

```text
logs/games-at-home.pid
```

You can stop the background process with:

```sh
kill "$(cat logs/games-at-home.pid)"
```

You can override the output locations:

```sh
LOG_FILE=/tmp/games-at-home.log PID_FILE=/tmp/games-at-home.pid npm run start:bg
```

## Local Accounts

GamesAtHome bootstraps accounts like Ollama-style local setup:

- If no account exists, the first registered account becomes `admin`.
- Every account after that is created as `user`.

Accounts are stored in `data/accounts.local.json`, which is also ignored by git.

## Games

Wrong Answers Only uses the configured model in two steps:

- Starting the game requests 3-4 broad kid-friendly topics.
- Choosing a topic requests 2-4 questions using a staged process: distinct facts or subtopics, one question per fact, then four plausible lettered answers with exactly one false answer.
- If fewer than 2 playable questions can be made for a topic, the backend asks for a related replacement topic and continues there.
- When players reach question 3 of the loaded set, or when only 2 questions loaded, the browser asks for another 2-4 questions in the background.
- Each follow-up request sends the already-used prompts so the model can avoid repeats, and failed items are regenerated without throwing away the whole batch.
- Players can reveal the false answer early, or wait for the 60-second timer to reveal it.

Mystery Object uses the configured model as an answer keeper:

- Players choose a broad category, or surprise me.
- The backend asks the model for one familiar secret object and an opening clue.
- The secret object stays on the server and is not sent to the browser until players solve the mystery or run out of questions.
- Players ask yes-or-no questions or make guesses, and the model answers briefly without revealing the object too early.

Text Adventure uses the configured model as a story guide:

- Players choose a kid-friendly theme.
- Players enter an adventurer name and what kind of character they want to be.
- The backend asks the model for a one-paragraph story start, then makes a separate request for exactly two next-action choices.
- Each choice asks the model for the next small story paragraph, then makes a separate request for two more choices.
- Adventures stay short and kid-friendly, with a turn limit so the story can wrap up.

Potion Lab uses the configured model as a playful potion namer:

- Players choose 2 or 3 ingredients from an expanded lab shelf or randomize a selection.
- The browser renders an animated Three.js cauldron and frog companion locally.
- The backend validates the selected ingredient ids, then asks the model for a short kid-friendly potion name, pretend effect, and reveal.
- Code normalizes the response and blends ingredient colors so the cauldron always has a usable potion color.
- After mixing, players can test the potion and watch the frog react based on the ingredient combination.

Constellation Stories uses the configured model as a sky storyteller:

- Players choose a broad kid-friendly story theme.
- Players connect 3 to 7 stars in an interactive Three.js night sky.
- The backend validates the selected star ids and positions, then asks the model for a short pretend constellation title, story, and message.
- The star map is rendered locally; only the selected shape and theme are sent to the model.

Tilt Rally is a motion-friendly Three.js racing game:

- Players choose from kid-friendly race tracks.
- On iPad, players can tap Enable tilt and steer by leaning the device.
- Laptops and non-motion browsers can steer with arrow keys, A/D, or the on-screen left and right buttons.
- The track, kart, obstacles, and finish gate render locally so steering stays responsive.

## Reset Local Accounts

Stop the server, then remove `data/accounts.local.json`. The next registered account will become the admin again.
