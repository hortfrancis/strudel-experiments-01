const fs = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');

const projectRoot = process.cwd();
const mapUrl = process.env.STRUDEL_SAMPLES_URL || 'http://localhost:5432/';

function info(message) {
  console.log(`[samples:validate] ${message}`);
}

function fail(message) {
  console.error(`[samples:validate] ${message}`);
  process.exit(1);
}

async function listStrudelFiles(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) {
      continue;
    }

    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listStrudelFiles(fullPath)));
      continue;
    }

    if (entry.isFile() && entry.name.endsWith('.strudel.js')) {
      files.push(fullPath);
    }
  }

  return files;
}

function extractSampleRefs(source) {
  const refs = [];
  const callRegex = /\bs\s*\(\s*"([^"\\]*(?:\\.[^"\\]*)*)"\s*\)/g;
  let callMatch;

  while ((callMatch = callRegex.exec(source)) !== null) {
    const mini = callMatch[1];
    const tokenRegex = /\b([A-Za-z][A-Za-z0-9_-]*)(?::\d+)?\b/g;
    let tokenMatch;

    while ((tokenMatch = tokenRegex.exec(mini)) !== null) {
      const symbol = tokenMatch[1];
      refs.push(symbol);
    }
  }

  return refs;
}

function loadSampleMap(urlString) {
  return new Promise((resolve, reject) => {
    let url;
    try {
      url = new URL(urlString);
    } catch {
      reject(new Error(`Invalid URL: ${urlString}`));
      return;
    }

    const req = http.get(url, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        if (res.statusCode !== 200) {
          reject(new Error(`Expected HTTP 200, got ${res.statusCode}`));
          return;
        }

        try {
          const parsed = JSON.parse(body);
          resolve(parsed);
        } catch {
          reject(new Error('Response was not valid JSON'));
        }
      });
    });

    req.on('error', reject);
    req.setTimeout(4000, () => {
      req.destroy(new Error('Request timed out'));
    });
  });
}

async function main() {
  const sampleMap = await loadSampleMap(mapUrl);
  const availableNames = new Set(Object.keys(sampleMap).filter((key) => key !== '_base'));

  const files = await listStrudelFiles(projectRoot);
  if (files.length === 0) {
    info('No .strudel.js files found.');
    return;
  }

  const used = new Map();
  for (const file of files) {
    const src = await fs.readFile(file, 'utf8');
    const refs = extractSampleRefs(src);
    refs.forEach((name) => {
      if (!used.has(name)) {
        used.set(name, []);
      }
      used.get(name).push(path.relative(projectRoot, file));
    });
  }

  const missing = [...used.keys()].filter((name) => !availableNames.has(name));

  if (missing.length > 0) {
    const details = missing
      .map((name) => `- ${name} (used in: ${[...new Set(used.get(name))].join(', ')})`)
      .join('\n');

    fail(`Found sample names not present in strudel.json:\n${details}`);
  }

  info(`All sample refs from s("...") calls exist in strudel.json (${used.size} symbol(s) checked).`);
}

main().catch((error) => {
  fail(error.message);
});
