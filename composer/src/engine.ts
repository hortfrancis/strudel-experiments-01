/**
 * StrudelEngine — single integration boundary for all @strudel/web calls.
 * No Strudel API is called outside this module.
 */

export interface StrudelEngine {
  init(): Promise<void>;
  play(code: string, bpm?: number): Promise<void>;
  stop(): void;
  /** Re-fetches the sampler server map so newly generated files are usable. */
  reloadSamples(): Promise<void>;
}

// URL of the local @strudel/sampler server (npm run samples).
const SAMPLER_URL = 'http://localhost:5432';

// @strudel/web lazily imported so Vite doesn't choke on it at module parse time.
type StrudelWebModule = {
  initStrudel: (options?: Record<string, unknown>) => void;
  initAudio: () => Promise<void>;
  evaluate: (code: string) => Promise<unknown>;
  hush: () => void;
  samples: (url: string) => Promise<void>;
};

let mod: StrudelWebModule | null = null;
let audioReady = false;

async function loadMod(): Promise<StrudelWebModule> {
  if (!mod) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mod = (await import('@strudel/web')) as any;
  }
  return mod!;
}

const engine: StrudelEngine = {
  async init() {
    if (audioReady) return;
    const { initStrudel, samples } = await loadMod();
    initStrudel({
      // Load the local sampler server so ElevenLabs-generated files in
      // samples/<name>/ are available as sound("<name>") in patterns.
      // Fails silently if the server isn't running.
      prebake: () => samples(SAMPLER_URL).catch(() => {}),
    });
    audioReady = true;
  },

  async play(code: string, bpm = 120) {
    const { evaluate } = await loadMod();
    // Inject cps so BPM is respected. 1 cycle = 1 bar in 4/4 → cps = bpm/240.
    const cps = bpm / 60 / 4;
    await evaluate(`setcps(${cps})\n${code}`);
  },

  stop() {
    if (!mod) return;
    mod.hush();
  },

  async reloadSamples() {
    const { samples } = await loadMod();
    await samples(SAMPLER_URL).catch(() => {});
  },
};

export default engine;
