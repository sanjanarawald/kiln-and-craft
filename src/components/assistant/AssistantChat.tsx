'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Bot, Phone, X } from 'lucide-react';
import type { Interactions } from '@google/genai';
import {
  cardsFor,
  proposeBooking,
  searchWorkshops,
  type BookingProposal,
  type WorkshopResult,
  type WorkshopSearch,
} from '@/lib/assistant';
import { useAppStore } from '@/lib/store';
import { useVoice } from '@/components/assistant/useVoice';
import { BookingCard } from '@/components/assistant/BookingCard';

interface Line {
  from: 'you' | 'assistant';
  text: string;
  workshops?: WorkshopResult[];
  more?: number; // matches without a card
  id?: number;
  shown?: number; // characters revealed so far, while the reply is being read aloud
}

const MAX_TOOL_ROUNDS = 4;

function Avatar({ className }: { className: string }) {
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-kiln to-kiln-hover text-white ${className}`}
    >
      <Bot className="h-[55%] w-[55%]" />
    </span>
  );
}

// The chat itself, used by the /assistant page and by the floating panel.
export function AssistantChat({ panel = false, open = true }: { panel?: boolean; open?: boolean }) {
  const { events, hydrated } = useAppStore();
  const [lines, setLines] = useState<Line[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  // The full conversation sent to Gemini. It is only ever added to.
  const history = useRef<Interactions.Step[]>([]);
  const turnNumber = useRef(0); // the newest message wins
  const unanswered = useRef<Interactions.Step | null>(null);
  const [proposal, setProposal] = useState<BookingProposal | null>(null);

  const voice = useVoice({
    onUtterance: (heard) => void ask(heard),
    onIdle: () => {
      voice.end();
      setNotice('Voice ended after a few quiet minutes.');
    },
    onError: setError,
  });

  // Keeps the newest words in view, as in a chat app.
  const bottom = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (lines.length) bottom.current?.scrollIntoView({ block: 'end' });
  }, [lines, voice.active, proposal, open]);

  // Closing the panel turns the microphone off.
  const endVoice = voice.end;
  const listening = voice.active;
  useEffect(() => {
    if (!open && listening) endVoice();
  }, [open, listening, endVoice]);

  function startVoice() {
    setError('');
    setNotice('');
    void voice.start();
  }

  // Typing during a voice conversation interrupts it, and the answer is still spoken.
  function send(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !hydrated || (busy && !voice.active)) return;
    voice.dropRecording();
    setDraft('');
    setNotice('');
    void ask(text);
  }

  // Puts the result of a confirmed booking into the chat, and tells the model about it.
  function booked(summary: string) {
    const id = ++turnNumber.current;
    unanswered.current = null;
    setBusy(false);
    setProposal(null);
    voice.stopSpeaking();
    history.current.push({
      type: 'user_input',
      content: [{ type: 'text', text: `(The user pressed Confirm booking. ${summary})` }],
    });
    const spoken = voice.activeRef.current;
    setLines((prev) => [
      ...prev,
      { from: 'assistant', text: summary, id, shown: spoken ? 0 : undefined },
    ]);
    if (spoken) read(id, summary);
  }

  // Speaks a reply, revealing its text in step.
  function read(id: number, text: string) {
    voice.speak(text, (characters) =>
      setLines((prev) =>
        prev.map((line) =>
          line.id === id
            ? { ...line, shown: characters < text.length ? characters : undefined }
            : line
        )
      )
    );
  }

  async function ask(text: string) {
    const mine = ++turnNumber.current;
    voice.stopSpeaking();
    setError('');
    setBusy(true);
    setLines((prev) => [...prev, { from: 'you', text }]);

    // A message sent before the last one was answered replaces that turn but is remembered.
    if (unanswered.current) history.current.push(unanswered.current);
    const today = new Date().toLocaleDateString('en-CA');
    const message = history.current.length ? text : `(Today is ${today}.) ${text}`;
    const question: Interactions.Step = {
      type: 'user_input',
      content: [{ type: 'text', text: message }],
    };
    unanswered.current = question;
    // Kept aside until the reply is complete, so a failed turn does not corrupt the chat.
    const turn: Interactions.Step[] = [question];
    let found: WorkshopResult[] = [];
    let more = 0;

    try {
      for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
        const res = await fetch('/api/assistant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ steps: [...history.current, ...turn] }),
        });
        const data = await res.json();
        if (mine !== turnNumber.current) return;
        if (!res.ok) throw new Error(data.error);

        // Kept exactly as received: Gemini needs its own thought records back.
        const steps = (data.steps as Interactions.Step[]).filter((s) => s.type !== 'user_input');
        turn.push(...steps);

        if (data.status === 'requires_action') {
          for (const step of steps) {
            if (step.type !== 'function_call') continue;
            let result: object;
            if (step.name === 'prepare_booking') {
              const outcome = proposeBooking(events, step.arguments);
              setProposal('proposal' in outcome ? outcome.proposal : null);
              result =
                'proposal' in outcome
                  ? { status: 'waiting for the user to press Confirm booking', ...outcome.proposal }
                  : outcome;
            } else {
              const search = searchWorkshops(events, step.arguments as WorkshopSearch);
              found = cardsFor(search, (step.arguments as WorkshopSearch).show_top);
              more = found.length ? search.totalMatches - found.length : 0;
              result = { ...search, cardsShown: found.length };
            }
            turn.push({
              type: 'function_result',
              name: step.name,
              call_id: step.id,
              result: JSON.stringify(result),
            });
          }
          continue;
        }

        if (data.status !== 'completed') throw new Error('The assistant could not answer that.');
        const reply = steps
          .flatMap((s) => (s.type === 'model_output' ? (s.content ?? []) : []))
          .flatMap((c) => (c.type === 'text' ? [c.text] : []))
          .join('\n');
        history.current.push(...turn);
        unanswered.current = null;

        const spoken = voice.activeRef.current;
        setLines((prev) => [
          ...prev,
          {
            from: 'assistant',
            text: reply,
            workshops: found,
            more,
            id: mine,
            shown: spoken ? 0 : undefined,
          },
        ]);
        if (spoken) read(mine, reply);
        return;
      }
      throw new Error('The assistant took too many steps. Try asking more simply.');
    } catch (err) {
      if (mine !== turnNumber.current) return;
      unanswered.current = null;
      setError(err instanceof Error ? err.message : 'Something went wrong.');
      setDraft(text);
    } finally {
      if (mine === turnNumber.current) setBusy(false);
    }
  }

  const status = voice.hearing
      ? 'Hearing you…'
      : voice.speaking
        ? 'Speaking. Talk to interrupt.'
        : voice.transcribing || busy
          ? 'Thinking…'
          : 'Listening…';

  const intro = 'Ask about upcoming events, for example “beginner pottery under $80”.';

  return (
    <div
      className={
        panel
          ? 'flex min-h-0 flex-1 flex-col'
          : 'mx-auto w-full max-w-[720px] px-5 pb-20 pt-10 sm:px-8'
      }
    >
      {!panel && (
        <>
          <h1 className="font-serif text-[34px] font-semibold tracking-tight text-ink">
            Booking assistant
          </h1>
          <p className="mt-1.5 text-[13.5px] text-ink-body">{intro}</p>
        </>
      )}

      {/* A large welcome until the chat starts, then a slim bar that leaves room for messages. */}
      {panel && (
        <div
          className={`flex items-center border-b border-blush-border px-4 ${
            lines.length ? 'gap-3 py-3' : 'flex-col gap-2 pb-4 pt-6 text-center'
          }`}
        >
          <Avatar className={lines.length ? 'h-9 w-9' : 'h-20 w-20'} />
          <div>
            <p className="font-serif text-[18px] font-semibold text-ink">Event Booking Assistant</p>
            <p className="text-[13px] text-ink-muted">Ready to help</p>
          </div>
        </div>
      )}

      <div
        className={
          panel ? 'm-3 min-h-0 flex-1 overflow-y-auto rounded-2xl bg-blush/50 p-3' : ''
        }
      >
        {panel && (
          <div className="mb-3 flex items-start gap-2">
            <Avatar className="h-7 w-7" />
            <p className="rounded-2xl bg-white px-4 py-3 text-[13.5px] text-ink shadow-sm">
              Hello! I&rsquo;m your event booking assistant. What would you like to make, and in
              which city?
            </p>
          </div>
        )}
        <div className={`flex flex-col gap-3 ${panel ? '' : 'mt-8'}`} aria-live="polite">
          {lines.map((line, i) =>
            line.shown === 0 ? null : (
              <div
                key={i}
                className={`rounded-2xl border border-blush-border px-4 py-3 text-[13.5px] text-ink ${
                  line.from === 'you' ? 'self-end bg-blush' : 'self-start bg-white'
                }`}
              >
                <p className="whitespace-pre-wrap">{line.text.slice(0, line.shown)}</p>
                {line.shown === undefined &&
                  line.workshops?.map((w) => (
                    <div key={w.slug} className="mt-3 border-t border-blush-border pt-3">
                      <p className="font-semibold">{w.title}</p>
                      <p className="text-ink-body">
                        {w.when} · {w.city} · ${w.priceUsd} · {w.seatsLeft} seats left
                      </p>
                      <Link href={`/events/${w.slug}`} className="underline">
                        View and book
                      </Link>
                    </div>
                  ))}
                {line.shown === undefined && !!line.more && (
                  <Link href="/discover" target="_blank" className="mt-3 block underline">
                    See all on Discover ({line.more} more)
                  </Link>
                )}
              </div>
            )
          )}
          {proposal && (
            <BookingCard
              key={`${proposal.eventId}-${proposal.seats}`}
              proposal={proposal}
              onBooked={booked}
              onDismiss={() => setProposal(null)}
            />
          )}
          {!voice.active && busy && <p className="text-[13px] text-ink-muted">Thinking…</p>}
          {notice && <p className="text-[13px] text-ink-muted">{notice}</p>}
          {error && (
            <p role="alert" className="text-[13px] text-ink">
              {error}
            </p>
          )}
        </div>
        <div ref={bottom} />
      </div>

      <div className={panel ? 'px-3 pb-3' : 'mt-3'}>
        {voice.active && (
          <p
            role="status"
            className="mx-auto mt-1 flex w-fit items-center gap-2 rounded-full border border-blush-border bg-blush px-4 py-1.5 text-[13px] font-semibold text-ink"
          >
            <span
              aria-hidden
              className={`h-2.5 w-2.5 rounded-full motion-safe:animate-pulse ${
                voice.speaking ? 'bg-kiln' : voice.transcribing || busy ? 'bg-ink-subtle' : 'bg-sage'
              }`}
            />
            {status}
          </p>
        )}

        <form onSubmit={send} className={`flex gap-2 ${voice.active ? 'mt-3' : ''}`}>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            aria-label="Your message"
            placeholder="Ask about events"
            maxLength={500}
            className="min-w-0 flex-1 rounded-full border border-blush-border bg-white px-4 py-2 text-[13.5px] text-ink"
          />
          {voice.active && (
            <button
              type="button"
              onClick={voice.end}
              aria-label="End voice conversation"
              className="kc-btn-primary"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          {draft.trim() || voice.active ? (
            <button
              key="send"
              type="submit"
              disabled={!hydrated || !draft.trim() || (busy && !voice.active)}
              className="kc-btn-primary"
            >
              Send
            </button>
          ) : (
            <button
              key="voice"
              type="button"
              onClick={startVoice}
              disabled={!hydrated}
              aria-label="Start voice conversation"
              className="kc-btn-primary"
            >
              <Phone className="h-4 w-4" />
            </button>
          )}
        </form>
        {panel && !voice.active && (
          <p className="mt-2 text-center text-[12px] text-ink-muted">
            Type, or tap the call button to talk.
          </p>
        )}
      </div>
    </div>
  );
}
