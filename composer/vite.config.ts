import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { IncomingMessage, ServerResponse } from 'node:http';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load .env from the repo root (one level above composer/)
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

// Samples live at <repo-root>/samples/elevenlabs/
const SAMPLES_ROOT = path.resolve(__dirname, '..', 'samples', 'elevenlabs');
const ELEVENLABS_API = 'https://api.elevenlabs.io/v1/sound-generation';

/** Turns a free-text prompt into a filesystem-safe key, e.g. "Big sci-fi riser" → "big-sci-fi-riser" */
function promptToKey(prompt: string): string {
  return prompt
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'sound';
}

/** Read the full body of a Node IncomingMessage. */
function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk: Buffer) => (data += chunk.toString()));
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'elevenlabs-generate',
      configureServer(server) {
        server.middlewares.use(
          '/api/generate-sound',
          async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
            if (req.method !== 'POST') { next(); return; }

            const apiKey = process.env.ELEVENLABS_API_KEY;
            if (!apiKey) {
              res.writeHead(500, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ error: 'ELEVENLABS_API_KEY is not set. Add it to composer/.env' }));
              return;
            }

            try {
              const body = JSON.parse(await readBody(req));
              const prompt: string = (body.prompt ?? '').trim();
              if (!prompt) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'prompt is required' }));
                return;
              }

              const key = (body.name ?? '').trim() || promptToKey(prompt);

              // Call ElevenLabs sound-generation endpoint
              const elRes = await fetch(ELEVENLABS_API, {
                method: 'POST',
                headers: {
                  'xi-api-key': apiKey,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  text: prompt,
                  duration_seconds: null,
                  prompt_influence: 0.3,
                }),
              });

              if (!elRes.ok) {
                const msg = await elRes.text();
                res.writeHead(502, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: `ElevenLabs ${elRes.status}: ${msg}` }));
                return;
              }

              // Save the MP3 so the sampler server picks it up
              const dir = path.join(SAMPLES_ROOT, key);
              fs.mkdirSync(dir, { recursive: true });
              const buf = Buffer.from(await elRes.arrayBuffer());
              fs.writeFileSync(path.join(dir, '001.mp3'), buf);

              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ key }));
            } catch (err) {
              res.writeHead(500, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ error: String(err) }));
            }
          },
        );
      },
    },
  ],
  optimizeDeps: {
    exclude: ['@strudel/web'],
  },
});
