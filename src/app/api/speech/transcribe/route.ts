// Turns a short voice recording into text with ElevenLabs Scribe.
import { NextResponse } from 'next/server';
import { rateLimiter } from '@/lib/rate-limit';

const MAX_BYTES = 2 * 1024 * 1024;
const tooMany = rateLimiter(60);
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  if (tooMany(request)) return fail('Too many recordings. Please wait a few minutes.', 429);

  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) return fail('Voice is not set up: add ELEVENLABS_API_KEY to .env.local.', 503);

  const audio = await request.blob();
  if (!audio.size) return fail('The recording was empty.', 400);
  if (audio.size > MAX_BYTES) return fail('That recording is too long.', 413);

  const form = new FormData();
  form.append('model_id', 'scribe_v3');
  form.append('tag_audio_events', 'false'); // no "(coughs)" in place of words
  form.append('file', audio, 'speech');

  try {
    const response = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
      method: 'POST',
      headers: { 'xi-api-key': apiKey },
      body: form,
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error(`${response.status}: ${await response.text()}`);
    const { text } = await response.json();
    return NextResponse.json({ text });
  } catch (error) {
    console.error(error);
    return fail('Could not understand the recording. Please try again.', 502);
  }
}
