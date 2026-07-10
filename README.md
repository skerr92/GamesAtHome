# GamesAtHome

GamesAtHome is a locally hosted web app for digital family game night. It is meant to run on a home computer or laptop, cast nicely to a TV, and support games that can use an LLM endpoint for fresh prompts, stories, clues, and twists.

## Start Locally

1. Install Node.js 22 or newer.
2. Copy `secrets.local.example.json` to `secrets.local.json`.
3. Set `LLM_ENDPOINT` and `MODEL_NAME` for your local or reachable LLM.
4. Install dependencies:

```sh
npm install
```

5. Run the app:

```sh
npm start
```

Open `http://localhost:5177`.

To start it as a background process with output written to `logs/games-at-home.log`:

```sh
npm run start:bg
```

The background starter checks for missing runtime npm packages and runs `npm install` before launch if needed.

## Accounts

If there are no local accounts yet, the first registered account becomes the `admin`. Every later registration becomes a `user`.

Local accounts are stored in `data/accounts.local.json`. Local secrets are stored in `secrets.local.json`. Both files are ignored by git.

See [Getting Started](docs/getting-started.md) for the full setup notes.

## Games

Wrong Answers Only starts by asking the configured model for 3-4 broad kid-friendly topics. After a topic is selected, it builds 2-4 questions through smaller model calls: facts or subtopics first, one prompt per fact, then four plausible lettered answers where exactly one is false. If a topic cannot produce at least 2 playable questions, the backend pivots to a related topic.

Mystery Object asks the model to choose a familiar secret object, then keeps that object on the server while players ask yes-or-no questions. The object is only revealed when players guess it or run out of questions.

Text Adventure lets players choose a kid-friendly theme, name an adventurer, pick what kind of character they are, and guide a short interactive story through two choices at a time.

Potion Lab uses Three.js for an animated cauldron and frog companion. Players choose or randomize 2 or 3 whimsical ingredients, then the model invents a short kid-friendly potion name, pretend effect, and reveal. After mixing, players can test the potion and watch the frog react.

Constellation Stories uses Three.js for an interactive night sky. Players connect 3 to 7 stars, choose a broad kid-friendly theme, and the model turns the shape into a short constellation story.

Tilt Rally uses Three.js for a lightweight 3D racing track. Players steer with iPad tilt after permission, keyboard arrows, or touch controls.
