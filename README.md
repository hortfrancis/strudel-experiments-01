# strudel-experiments-01

Strudel live-coding music experiments: a browser-based React Composer, VS Code workflow, and optional local custom sample serving via `@strudel/sampler`.

## What this repo contains

- **React Composer** (`composer/`) — Browser app to write, play, and recall Strudel patterns without VS Code:
  - Code editor, Play/Stop, BPM control
  - Save/load presets (localStorage)
  - Error display when code fails
- Strudel tune files (in `tracks/`):
  - `tracks/one.strudel.js` — "Late Night Drive" layered synth + drums
  - `tracks/two.strudel.js` — distorted variant of Late Night Drive
  - `tracks/time.strudel.js` — Pink Floyd "Time" approximation
  - `tracks/tutorial.strudel.js` — prebake-based tutorial experiments
- Local sample tooling:
  - `scripts/sampler-smoke.cjs` — endpoint + JSON health check
  - `scripts/validate-sample-refs.cjs` — static scan for missing sample refs
- Design docs:
  - `LLD.md` — low-level design
  - `specs/react-composer.md` — Composer spec

> **Note:** The included tunes use Strudel's built-in synths and drum sounds (`bd`, `sd`, `hh`, `sawtooth`, `triangle`, etc.) so they play without any local sample files. The sample tooling is available for when you add your own audio.

## Prerequisites

- Node.js 18+
- For **Option B (VS Code)**: VS Code + [Strudel VS extension](https://marketplace.visualstudio.com/items?itemName=tidalcycles.strudel)

## Quick Start

1. Install dependencies:

```bash
npm install
```

### Option A: Browser Composer

2. Run the Composer (starts sample server + Vite dev server):

```bash
npm run composer
```

3. Open the URL shown (typically `http://localhost:5173`), click **Enable Audio**, then write or paste a Strudel pattern and press Play.

### Option B: VS Code

2. Open any `tracks/*.strudel.js` file in VS Code and evaluate with **Cmd+Enter**.

The included tunes work out of the box with built-in sounds — no sample server needed.

### Adding local samples (optional)

3. Create local sample folders:

```bash
npm run samples:init
```

4. Add audio files (`.wav`, `.mp3`, `.ogg`) into:

- `samples/kick/`
- `samples/snare/`
- `samples/hh/`

5. Start local sample server:

```bash
npm run samples
```

6. In your Strudel file, load local samples:

```js
await samples(String.raw`http://localhost:5432`);
```

## npm Scripts

- `npm run composer`  
  Start sample server + React Composer dev server (browser-based pattern editor).

- `npm run composer:vite`  
  Start only the Composer Vite dev server (requires sample server separately if using local samples).

- `npm run samples:init`  
  Create starter local sample directories.

- `npm run samples`  
  Start local sample server from `samples/`.

- `npm run samples:smoke`  
  Check server reachability + valid sample-map JSON.

- `npm run samples:validate`  
  Scan `.strudel.js` files and report sample names not present in local map.

- `npm run samples:check`  
  Run smoke + validate.

- `npm run samples:preflight`
  Run checks and print next-step reminder.

- `npm run elevenlabs:generate -- --name <sound-name> --prompt <"description"> [--duration <0.5-30>] [--influence <0.0-1.0>] [--loop]`
  Generate a sound effect via the ElevenLabs API and save it to `samples/elevenlabs/<name>/`. Requires `ELEVENLABS_API_KEY` in `.env`.

  ```bash
  npm run elevenlabs:generate -- --name riser --prompt "tense cinematic riser"
  ```

- `npm run test`  
  Run Vitest unit tests (covers `scripts/sfx-utils.ts` and related helpers).

- `npm run typecheck`  
  Run TypeScript type checking (no emit).

## Testing

Tests use [Vitest](https://vitest.dev/). Run once with `npm run test`, or use `npx vitest` for watch mode during development. Tests cover the ElevenLabs SFX helpers (`scripts/sfx-utils.ts`).

## Notes about validation

- `samples:smoke` can pass with **0 sound keys** if your folders are empty.
- `samples:validate` will fail if tune files reference sounds not present in your local sample map.
- Some sounds may come from Strudel defaults or external prebakes; local validation is strict by design.

## Strudel VS Tips

- If **Cmd+Enter** inserts a newline instead of evaluating, set file language mode to **Strudel**.
- Ensure Strudel audio is connected in the Strudel panel.

## Development Workflow

**Composer (browser):** Run `npm run composer` and iterate in the browser. The sample server and Vite dev server start together.

**VS Code:** Typical session:

1. Keep sample server running:

```bash
npm run samples
```

2. In another terminal, preflight checks:

```bash
npm run samples:preflight
```

3. Iterate in `.strudel.js` files and evaluate with **Cmd+Enter**.

## Troubleshooting

### `sound <name> not found`

- Add matching audio files under `samples/<name>/`
- Restart `npm run samples` if needed
- Re-run `npm run samples:validate`

### Smoke check fails

- Confirm server is running
- Verify `http://localhost:5432` is reachable

### Need a different sample URL

Override endpoint for checks:

```bash
STRUDEL_SAMPLES_URL=http://localhost:5432 npm run samples:check
```

## Git Notes

The `.gitignore` excludes `node_modules/` and `samples/` (user audio files).
Keep `package-lock.json` committed for reproducible installs.
Include custom sample packs separately if they are large or separately licensed.

## License

ISC (see `package.json`). Add a dedicated LICENSE file if publishing publicly.
