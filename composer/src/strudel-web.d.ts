declare module '@strudel/web' {
  /** Sets up the Strudel scheduler, audio, and globals. Must be called once before evaluate(). */
  export function initStrudel(options?: Record<string, unknown>): void;
  /** Evaluate and play a Strudel pattern string. */
  export function evaluate(code: string): Promise<{ pattern: unknown }>;
  /** Stop all currently playing patterns. */
  export function hush(): void;
  /** Load a sample map from a URL (e.g. the local @strudel/sampler server). */
  export function samples(url: string): Promise<void>;
}
