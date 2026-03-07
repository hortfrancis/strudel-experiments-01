# ElevenLabs Sound Effects Integration

Generate custom sound effects from text prompts and drop them into the local sample library for use in Strudel patterns.

---

## Overview

The ElevenLabs Sound Effects API converts a natural-language text prompt into an audio file. This spec describes a TypeScript CLI script (`scripts/generate-sfx.ts`) that calls the API and saves the output to `samples/<name>/`, making it immediately available to the `@strudel/sampler` server and playable in any `.strudel.js` track.

---

## API Reference

**Endpoint:** `POST https://api.elevenlabs.io/v1/sound-generation`

**Auth:** `xi-api-key` request header

**Request body (JSON):**

| Parameter | Type | Required | Notes |
|---|---|---|---|
| `text` | string | Yes | Natural-language description of the sound to generate |
| `model_id` | string | No | Defaults to `eleven_text_to_sound_v2` |
| `duration_seconds` | number | No | 0.5–30 seconds; omit to let the model decide |
| `prompt_influence` | number | No | 0.0–1.0, default 0.3 — higher = follows prompt more strictly |
| `loop` | boolean | No | Generates a seamlessly looping effect (v2 model only), default `false` |

**Query parameter:**

| Parameter | Type | Notes |
|---|---|---|
| `output_format` | string | e.g. `mp3_44100_128`, `mp3_22050_32`. Defaults to MP3. |

**Response:** `200 application/octet-stream` — raw audio binary (MP3 by default)

**Error:** `422` — JSON with `detail` array describing validation failures

**SDK:** `elevenlabs` npm package (`@elevenlabs/elevenlabs-js`)
- Method: `client.textToSoundEffects.convert({ text, duration_seconds?, prompt_influence?, ... })`
- Returns a Node.js `Readable` stream

---

## Dependencies

```bash
npm install --save-dev tsx typescript elevenlabs
```

- **`elevenlabs`** — official ElevenLabs JS/TS SDK; ESM package with dual output
- **`tsx`** — zero-config TypeScript runner for Node; no build step or `tsconfig.json` required
- **`typescript`** — type definitions for editor support

---

## Script: `scripts/generate-sfx.ts`

### Behaviour

1. Parses CLI arguments
2. Reads `ELEVENLABS_API_KEY` from `process.env`; exits non-zero with a clear message if missing
3. Creates `samples/<name>/` if it does not exist
4. Determines the next available index in that directory (e.g. if `001.mp3` exists, writes `002.mp3`)
5. Calls `client.textToSoundEffects.convert(...)` and pipes the returned stream to a file write stream
6. Prints the output path on success; exits non-zero on error

### CLI Signature

```
tsx scripts/generate-sfx.ts \
  --name   <sound-name>         # required — becomes the Strudel sample key
  --prompt <"text description"> # required — passed as `text` to the API
  [--duration  <0.5–30>]        # optional — seconds; omit for auto
  [--influence <0.0–1.0>]       # optional — prompt adherence, default 0.3
  [--loop]                      # optional — flag; generate a looping effect
```

### Argument parsing

Uses `node:util.parseArgs` (built-in since Node 18.3). No extra dependency.

```ts
import { parseArgs } from 'node:util';

const { values } = parseArgs({
  options: {
    name:      { type: 'string' },
    prompt:    { type: 'string' },
    duration:  { type: 'string' },
    influence: { type: 'string' },
    loop:      { type: 'boolean', default: false },
  },
});
```

### Output path

```
samples/<name>/001.mp3
samples/<name>/002.mp3   ← next call with same name
...
```

Files are numbered `001`–`999`. Multiple variations per name are supported.

### Error handling

| Condition | Behaviour |
|---|---|
| `ELEVENLABS_API_KEY` not set | Print `[elevenlabs] Error: ELEVENLABS_API_KEY is not set.`; exit 1 |
| `--name` or `--prompt` missing | Print usage hint; exit 1 |
| API returns non-200 | Print HTTP status + response body; exit 1 |
| Stream error | Print error message; exit 1 |

---

## npm Script

Add to `package.json`:

```json
"elevenlabs:generate": "tsx scripts/generate-sfx.ts"
```

### Usage examples

```bash
# Basic
npm run elevenlabs:generate -- --name riser --prompt "tense cinematic riser"

# With explicit duration
npm run elevenlabs:generate -- --name riser --prompt "tense cinematic riser" --duration 3

# Looping texture
npm run elevenlabs:generate -- --name rain --prompt "heavy rain on a tin roof" --loop

# High prompt adherence
npm run elevenlabs:generate -- --name glitch --prompt "digital glitch stutter" --influence 0.8
```

---

## Environment Variable

| Variable | Required | Notes |
|---|---|---|
| `ELEVENLABS_API_KEY` | Yes | Generate in ElevenLabs dashboard under API Keys |

Never commit this value. Set it in your shell or in a gitignored `.env`:

```bash
# .env  (add to .gitignore)
ELEVENLABS_API_KEY=your_key_here
```

Load into the current shell before running:

```bash
export $(cat .env)
npm run elevenlabs:generate -- ...
```

---

## Using Generated Samples in a Strudel Track

```js
// At the top of any .strudel.js file:
await samples('http://localhost:5432');

// Then use the sound name (= folder name under samples/):
sound("riser ~ ~ ~")
sound("rain*8").gain(0.3)
```

**Prerequisite:** `npm run samples` must be running so the sampler server is serving `samples/`.

---

## Validation Integration

No changes required. The existing `samples:validate` script already compares `s("...")` call symbols against the sample map returned by the server. Once a file exists at `samples/<name>/001.mp3` and the sampler server is running, any `s("<name>")` reference in a track file will pass validation automatically.

---

## Constraints and Non-Goals

- **TTS / voice generation** — out of scope; this spec covers sound effects only
- **Config file** — not used; all parameters are CLI arguments
- **`tsconfig.json`** — not required; `tsx` handles bare TypeScript
- **Auto-`.env` loading** — not implemented; no `dotenv` dependency
- **Audio post-processing** — not in scope; files are saved as-is from the API
- **Batch generation** — not in scope; run the script once per sound
