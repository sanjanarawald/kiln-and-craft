// Transcribes an audio file with ElevenLabs Scribe and reports how long it took.
// Run: node --env-file=.env.local scripts/test-stt.mjs path/to/audio.mp3
import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';

const MODEL_ID = 'scribe_v3';

const apiKey = process.env.ELEVENLABS_API_KEY;
const path = process.argv[2];
if (!apiKey || !path) {
  console.error(apiKey ? 'Pass an audio file path.' : 'ELEVENLABS_API_KEY is missing.');
  process.exit(1);
}

const form = new FormData();
form.append('model_id', MODEL_ID);
form.append('file', new Blob([await readFile(path)]), basename(path));

const started = performance.now();
const response = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
  method: 'POST',
  headers: { 'xi-api-key': apiKey },
  body: form,
});

if (!response.ok) {
  console.error(`Request failed (${response.status}): ${await response.text()}`);
  process.exit(1);
}

const result = await response.json();
console.log(`Model:      ${MODEL_ID}`);
console.log(`Total:      ${Math.round(performance.now() - started)} ms`);
console.log(`Language:   ${result.language_code}`);
console.log(`Transcript: ${result.text}`);
