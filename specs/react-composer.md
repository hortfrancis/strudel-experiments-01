# React + Strudel: Minimal Composer Spec

**One sentence:** A browser tab where a sound engineer can write, play, and recall Strudel patterns — without VS Code.

---

## What it does

- Load the app, click Enable Audio once
- Write or paste a Strudel pattern in a code editor
- Press Play / Stop
- Adjust BPM
- Save the current pattern as a named preset
- Switch between saved presets
- See errors when code fails

That's the whole product.

---

## What it doesn't do (v1)

No sharing, no accounts, no AI, no visualiser, no sample management, no collaboration.

---

## Stack

- React + Vite + TypeScript
- `@strudel/web` for audio
- `@uiw/react-codemirror` for the editor
- `localStorage` for preset storage

---

## Single integration boundary

```ts
interface StrudelEngine {
  init(): Promise<void>;
  play(code: string): Promise<void>;
  stop(): void;
}
```

One singleton. No Strudel calls anywhere else.

---

## Data model

```ts
type Preset = {
  id: string;
  name: string;
  code: string;
};
```

Stored as a JSON array in `localStorage`.

---

## UI — one page, three columns

```
[ Preset list ] [ Code editor          ] [ Controls  ]
                 Play  Stop  BPM: [120]   Error panel
```

---

## Phases

**Phase 1 (spike, ~1 day):** Boot → enable audio → hardcoded pattern plays → Stop works.

**Phase 2 (useful, ~3 days):** Editor, Play/Stop wired to engine, BPM, error display, save/load presets from localStorage.

Ship after Phase 2. Everything else is Phase 3.

---

## Biggest risk

AGPL license — review before shipping publicly if the app is commercial.
