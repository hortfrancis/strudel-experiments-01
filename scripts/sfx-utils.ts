import { readdir } from "node:fs/promises";

export interface CliArgs {
  name: string;
  prompt: string;
  duration?: number;
  influence?: number;
  loop: boolean;
}

export function parseCliArgs(raw: {
  name?: string;
  prompt?: string;
  duration?: string;
  influence?: string;
  loop?: boolean;
}): CliArgs {
  if (!raw.name) throw new Error("--name is required");
  if (!raw.prompt) throw new Error("--prompt is required");

  const args: CliArgs = {
    name: raw.name,
    prompt: raw.prompt,
    loop: raw.loop ?? false,
  };

  if (raw.duration != null) {
    const d = parseFloat(raw.duration);
    if (isNaN(d) || d < 0.5 || d > 30) {
      throw new Error("--duration must be between 0.5 and 30");
    }
    args.duration = d;
  }

  if (raw.influence != null) {
    const i = parseFloat(raw.influence);
    if (isNaN(i) || i < 0 || i > 1) {
      throw new Error("--influence must be between 0.0 and 1.0");
    }
    args.influence = i;
  }

  return args;
}

export async function nextFileIndex(dir: string): Promise<number> {
  const files = await readdir(dir);
  const indices = files
    .filter((f) => /^\d{3}\.mp3$/.test(f))
    .map((f) => parseInt(f.slice(0, 3), 10));
  if (indices.length === 0) return 1;
  return Math.max(...indices) + 1;
}

export function buildApiRequest(args: CliArgs) {
  return {
    text: args.prompt,
    ...(args.duration != null && { durationSeconds: args.duration }),
    ...(args.influence != null && { promptInfluence: args.influence }),
    ...(args.loop && { loop: true }),
  };
}
