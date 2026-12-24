// One turn of the booking assistant. The API key stays here; tools run in the browser.
import { GoogleGenAI, type Interactions } from '@google/genai';
import { NextResponse } from 'next/server';
import { rateLimiter } from '@/lib/rate-limit';

const SYSTEM = `You are the booking assistant for Kiln & Craft, which lists craft workshops.
Help the user find workshops. Use search_workshops for anything about what is on, and only state facts it returned.
The user may say event, workshop, class or session: they all mean the listings you search. Call them "events" in your replies.
Prices are in US dollars. Replies are read aloud, so keep them to one or two short sentences, under 30 words, with no lists or markdown.
A search result says how many cards the user sees under your reply (cardsShown). A card holds the time, venue, price and seats, so never recite them all.
With one match, give only its craft, city, day and price. With two or three, say how many and ask which one they prefer.
With more than three, no cards show: say how many there are and ask one question that narrows them, craft or city first, then date.
Set show_top when the user asks to see them, or has already answered two narrowing questions. Then say these are the soonest three.
Give time, venue, level or seats only when asked. Ask one question at a time, never ask for something already said, and do not ask for a name or email: the card collects them.
To book, use prepare_booking once you know the workshop and the number of seats. It does not book anything: it shows a confirmation card.
Then give the number of seats and the total, and ask the user to press Confirm booking. Never say a seat is booked unless a message says the booking is confirmed.
You cannot cancel or take payment. Cancelling is done on the My bookings page, and no money is collected yet.
If a request is unrelated to the workshops, say what you can help with.`;

const TOOLS: Interactions.Function[] = [
  {
    type: 'function',
    name: 'search_workshops',
    description:
      'Search upcoming workshops. Leave out any filter the user did not ask for. Returns up to five matches, soonest first.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description:
            'One specific keyword such as "linocut" or "indigo". Every word must match, so leave out general words like "class", "event" or "workshop".',
        },
        category: {
          type: 'string',
          enum: ['Pottery', 'Clay', 'Painting', 'Printmaking', 'Textiles', 'Woodcraft'],
        },
        skill_level: { type: 'string', enum: ['Beginner', 'Intermediate', 'All Levels'] },
        max_price: { type: 'number', description: 'Highest price per seat in US dollars.' },
        city: { type: 'string' },
        date_from: { type: 'string', description: 'Earliest date, YYYY-MM-DD.' },
        date_to: { type: 'string', description: 'Latest date, YYYY-MM-DD.' },
        show_top: {
          type: 'boolean',
          description: 'Show the soonest three even if more match.',
        },
      },
    },
  },
  {
    type: 'function',
    name: 'prepare_booking',
    description:
      'Show the user a card to confirm a booking. Use only after they say they want to book, with a slug returned by search_workshops.',
    parameters: {
      type: 'object',
      properties: {
        slug: { type: 'string' },
        seats: { type: 'integer', description: 'Number of seats the user asked for.' },
      },
      required: ['slug', 'seats'],
    },
  },
];

const tooMany = rateLimiter(60);
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  if (tooMany(request)) {
    return fail('Too many messages. Please wait a few minutes.', 429);
  }
  const body = await request.text();
  if (body.length > 60_000) return fail('This chat is too long. Reload to start again.', 413);

  let steps: Interactions.Step[];
  try {
    steps = JSON.parse(body).steps;
    if (!Array.isArray(steps) || steps.length === 0) throw new Error();
  } catch {
    return fail('Bad request.', 400);
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return fail('The assistant is not set up: add GEMINI_API_KEY to .env.local.', 503);
  }

  try {
    const gemini = new GoogleGenAI({ apiKey });
    const interaction = await gemini.interactions.create({
      model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
      input: steps,
      system_instruction: SYSTEM,
      tools: TOOLS,
      generation_config: { thinking_level: 'low' },
      store: false, // the browser keeps the conversation
    }, { timeout: 30_000, maxRetries: 1 });
    return NextResponse.json({ steps: interaction.steps, status: interaction.status });
  } catch (error) {
    console.error(error);
    const status = (error as { status?: number }).status;
    if (status === 401 || status === 403) return fail('The Gemini API key was rejected.', 502);
    if (status === 429) return fail('The free Gemini limit was reached. Try again later.', 429);
    if (status === 503) return fail('Gemini is overloaded right now. Try again in a minute.', 503);
    return fail('The assistant could not reply. Please try again.', 502);
  }
}
