const http = require('node:http');

const targetUrl = process.env.STRUDEL_SAMPLES_URL || 'http://localhost:5432/';

function fail(message) {
  console.error(`[samples:smoke] ${message}`);
  process.exit(1);
}

function ok(message) {
  console.log(`[samples:smoke] ${message}`);
}

let url;
try {
  url = new URL(targetUrl);
} catch {
  fail(`Invalid URL: ${targetUrl}`);
}

const request = http.get(url, (response) => {
  let body = '';
  response.setEncoding('utf8');
  response.on('data', (chunk) => {
    body += chunk;
  });
  response.on('end', () => {
    if (response.statusCode !== 200) {
      fail(`Expected HTTP 200 from ${targetUrl}, got ${response.statusCode}`);
    }

    let parsed;
    try {
      parsed = JSON.parse(body);
    } catch {
      fail(`Response from ${targetUrl} is not valid JSON`);
    }

    if (!parsed || typeof parsed !== 'object') {
      fail('strudel.json must be a JSON object');
    }

    const keys = Object.keys(parsed).filter((key) => key !== '_base');
    ok(`Server reachable. Loaded strudel.json with ${keys.length} sound key(s).`);
  });
});

request.on('error', (error) => {
  fail(`Could not reach ${targetUrl}: ${error.message}`);
});

request.setTimeout(4000, () => {
  request.destroy();
  fail(`Timed out connecting to ${targetUrl}`);
});
