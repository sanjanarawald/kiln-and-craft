// Reads a reply aloud with ElevenLabs.
import { NextResponse } from 'next/server';
import { rateLimiter } from '@/lib/rate-limit';

const MAX_CHARACTERS = 1000; // speech is billed per character
const tooMany = rateLimiter(60);
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  if (tooMany(request)) return fail('Too many spoken replies. Please wait a few minutes.', 429);

  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) return fail('Voice is not set up: add ELEVENLABS_API_KEY to .env.local.', 503);

  const { text } = await request.json().catch(() => ({ text: '' }));
  if (typeof text !== 'string' || !text.trim()) return fail('Nothing to read.', 400);

  // Sarah, a default female voice. Set ELEVENLABS_VOICE_ID to use another.
  const voice = process.env.ELEVENLABS_VOICE_ID || 'EXAVITQu4vr4xnSDxMaL';

  try {
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}/with-timestamps?output_format=mp3_44100_128`,
      {
        method: 'POST',
        headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: text.slice(0, MAX_CHARACTERS),
          model_id: 'eleven_flash_v2_5',
        }),
        signal: AbortSignal.timeout(30_000),
      }
    );
    if (!response.ok) throw new Error(`${response.status}: ${await response.text()}`);
    // The start time of each character lets the page show the words as they are spoken.
    const { audio_base64, alignment } = await response.json();
    return NextResponse.json({
      audio: audio_base64,
      startTimes: alignment?.character_start_times_seconds ?? [],
    });
  } catch (error) {
    console.error(error);
    return fail('Could not read the reply aloud.', 502);
  }
}
