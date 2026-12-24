// Speaks a test sentence with ElevenLabs, saves it as an MP3 and reports the timing.
// Run: node --env-file=.env.local scripts/test-tts.mjs "Optional sentence to speak"
import { mkdir, writeFile } from 'node:fs/promises';

const VOICE_ID = process.env.ELEVENLABS_VOICE_ID || 'JBFqnCBsd6RMkjVDRZzb'; // George, a default voice
const MODEL_ID = 'eleven_flash_v2_5';

const apiKey = process.env.ELEVENLABS_API_KEY;
if (!apiKey) {
  console.error('ELEVENLABS_API_KEY is missing. Add it to .env.local.');
  process.exit(1);
}

const text =
  process.argv[2] ??
  'The pottery class is on Saturday, October 24 at 2:00 PM, and two seats cost $96. Shall I book them?';

const started = performance.now();
const response = await fetch(
  `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}/stream?output_format=mp3_44100_128`,
  {
    method: 'POST',
    headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, model_id: MODEL_ID }),
  }
);

if (!response.ok) {
  console.error(`Request failed (${response.status}): ${await response.text()}`);
  process.exit(1);
}

const chunks = [];
let firstAudioMs;
for await (const chunk of response.body) {
  firstAudioMs ??= performance.now() - started;
  chunks.push(chunk);
}
const totalMs = performance.now() - started;

await mkdir('tts-output', { recursive: true });
const file = `tts-output/${MODEL_ID}-${Date.now()}.mp3`;
await writeFile(file, Buffer.concat(chunks));

console.log(`Model:       ${MODEL_ID}`);
console.log(`Characters:  ${text.length}`);
console.log(`First audio: ${Math.round(firstAudioMs)} ms`);
console.log(`Total:       ${Math.round(totalMs)} ms`);
console.log(`Saved:       ${file}`);
