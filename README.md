# strudel-experiments-01

Strudel live-coding music experiments in VS Code, with optional local custom sample serving via `@strudel/sampler`.

## What this repo contains

- Strudel tune files:
  - `one.strudel.js`
  - `two.strudel.js`
  - `time.strudel.js`
  - `tutorial.strudel.js`
- Local sample tooling:
  - `scripts/sampler-smoke.js`
  - `scripts/validate-sample-refs.js`
- Design doc:
  - `LLD.md`

## Prerequisites

- Node.js 18+
- VS Code
- Strudel VS extension

## Quick Start

1. Install dependencies:

```bash
npm install
```

2. Create local sample folders:

```bash
npm run samples:init
```

3. Add audio files (`.wav`, `.mp3`, `.ogg`) into:

- `samples/kick`
- `samples/snare`
- `samples/hh`

4. Start local sample server:

```bash
npm run samples
```

5. In your Strudel file, load local samples:

```js
await samples(String.raw`http://localhost:5432`)
```

6. Open a `.strudel.js` file in VS Code and evaluate with **Cmd+Enter**.

## npm Scripts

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

## Notes about validation

- `samples:smoke` can pass with **0 sound keys** if your folders are empty.
- `samples:validate` will fail if tune files reference sounds not present in your local sample map.
- Some sounds may come from Strudel defaults or external prebakes; local validation is strict by design.

## Strudel VS Tips

- If **Cmd+Enter** inserts a newline instead of evaluating, set file language mode to **Strudel**.
- Ensure Strudel audio is connected in the Strudel panel.

## Development Workflow

Typical session:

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

## GitHub Notes

Before pushing:

- Ensure `node_modules/` is ignored by Git
- Keep `package-lock.json` committed for reproducible installs
- Include any custom sample packs separately if they are large/licensed

## License

Add a license file if you plan to publish this publicly.
