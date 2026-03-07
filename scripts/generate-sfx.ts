import { parseArgs } from "node:util";
import { mkdir, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";

const { values } = parseArgs({
  options: {
    name: { type: "string" },
    prompt: { type: "string" },
    duration: { type: "string" },
    influence: { type: "string" },
    loop: { type: "boolean", default: false },
  },
});

if (!values.name || !values.prompt) {
  console.error(
    'Usage: tsx scripts/generate-sfx.ts --name <sound-name> --prompt <"text description"> [--duration <0.5-30>] [--influence <0.0-1.0>] [--loop]'
  );
  process.exit(1);
}

const apiKey = process.env.ELEVENLABS_API_KEY;
if (!apiKey) {
  console.error("[elevenlabs] Error: ELEVENLABS_API_KEY is not set.");
  process.exit(1);
}

const sampleDir = join("samples", values.name);
await mkdir(sampleDir, { recursive: true });

// Determine next available index
let nextIndex = 1;
const files = await readdir(sampleDir);
const indices = files
  .filter((f) => /^\d{3}\.mp3$/.test(f))
  .map((f) => parseInt(f.slice(0, 3), 10));
if (indices.length > 0) {
  nextIndex = Math.max(...indices) + 1;
}

const filename = String(nextIndex).padStart(3, "0") + ".mp3";
const outPath = join(sampleDir, filename);

const client = new ElevenLabsClient({ apiKey });

try {
  const stream = await client.textToSoundEffects.convert({
    text: values.prompt,
    ...(values.duration != null && {
      durationSeconds: parseFloat(values.duration),
    }),
    ...(values.influence != null && {
      promptInfluence: parseFloat(values.influence),
    }),
    ...(values.loop && { loop: true }),
  });

  // Collect the ReadableStream<Uint8Array> into a buffer
  const chunks: Uint8Array[] = [];
  const reader = (stream as ReadableStream<Uint8Array>).getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
  }

  const totalLength = chunks.reduce((sum, c) => sum + c.length, 0);
  const buffer = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    buffer.set(chunk, offset);
    offset += chunk.length;
  }

  await writeFile(outPath, buffer);
  console.log(outPath);
} catch (err: unknown) {
  if (err instanceof Error) {
    console.error(`[elevenlabs] Error: ${err.message}`);
  } else {
    console.error("[elevenlabs] Error:", err);
  }
  process.exit(1);
}
