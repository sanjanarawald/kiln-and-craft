'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

// How a voice conversation listens. Loudness is the RMS of the microphone signal.
const TICK_MS = 50;
const START_MS = 250; // this much sound counts as you starting to talk
const INTERRUPT_MS = 400; // a little more while the assistant is talking
const PAUSE_MS = 1200; // this long a silence ends your turn
const MAX_UTTERANCE_MS = 30_000;
const RESTART_MS = 5000; // keeps silence out of the recording while waiting
const IDLE_MS = 3 * 60 * 1000; // protects the free speech allowance
const MIN_LOUDNESS = 0.015;

// Says what actually went wrong, because each cause has a different fix.
function microphoneProblem(error: unknown) {
  if (!navigator.mediaDevices) {
    return 'The microphone only works on http://localhost or an https address.';
  }
  const name = error instanceof Error ? error.name : '';
  if (name === 'NotAllowedError') {
    return 'The microphone is blocked. Allow it in your browser and in Windows privacy settings, then reload.';
  }
  if (name === 'NotFoundError') return 'No microphone was found. Connect one and try again.';
  if (name === 'NotReadableError') {
    return 'The microphone could not start. Close other apps that are using it and try again.';
  }
  return `The microphone could not start (${name || 'unknown error'}).`;
}

interface Handlers {
  onUtterance: (text: string) => void;
  onIdle: () => void;
  onError: (message: string) => void;
}

interface Session {
  stream: MediaStream;
  source: MediaStreamAudioSourceNode;
  timer: number;
  recorder: MediaRecorder | null;
  recordingSince: number;
  loudSince: number;
  speechSince: number; // 0 while you are not talking
  lastSound: number;
  lastActivity: number;
  noise: number;
}

// A hands-free conversation: the microphone stays open from start() to end(),
// each pause sends what you said, and talking over a reply stops it.
export function useVoice(handlers: Handlers) {
  const [active, setActive] = useState(false);
  const [hearing, setHearing] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [pending, setPending] = useState(0); // recordings being written down
  const latest = useRef(handlers);
  latest.current = handlers;
  const activeRef = useRef(false);
  const generation = useRef(0); // goes up on end(), so late results are ignored
  const session = useRef<Session | null>(null);
  const audioContext = useRef<AudioContext | null>(null);
  const finishSpeaking = useRef<(() => void) | null>(null);
  const toSend = useRef(new WeakSet<MediaRecorder>()); // recordings with speech in them

  const stopSpeaking = useCallback(() => finishSpeaking.current?.(), []);

  const end = useCallback(() => {
    generation.current++;
    activeRef.current = false;
    const current = session.current;
    session.current = null;
    if (current) {
      window.clearInterval(current.timer);
      discard(current);
      current.source.disconnect();
      current.stream.getTracks().forEach((track) => track.stop());
    }
    stopSpeaking();
    setActive(false);
    setHearing(false);
    setPending(0);
  }, [stopSpeaking]);

  async function transcribe(audio: Blob) {
    const mine = generation.current;
    setPending((n) => n + 1);
    try {
      const res = await fetch('/api/speech/transcribe', { method: 'POST', body: audio });
      const data = await res.json();
      if (mine !== generation.current) return;
      if (!res.ok) throw new Error(data.error);
      const text = data.text?.trim();
      if (text) latest.current.onUtterance(text.slice(0, 500)); // noise gives no words
    } catch (e) {
      if (mine === generation.current) {
        latest.current.onError(e instanceof Error ? e.message : 'Voice failed.');
      }
    } finally {
      if (mine === generation.current) setPending((n) => Math.max(0, n - 1));
    }
  }

  function record(current: Session) {
    const chunks: Blob[] = [];
    const recorder = new MediaRecorder(current.stream);
    recorder.ondataavailable = (e) => chunks.push(e.data);
    recorder.onstop = () => {
      if (toSend.current.has(recorder)) {
        void transcribe(new Blob(chunks, { type: recorder.mimeType }));
      }
    };
    recorder.start();
    current.recorder = recorder;
    current.recordingSince = Date.now();
  }

  function discard(current: Session) {
    if (current.recorder?.state === 'recording') current.recorder.stop();
    current.recorder = null;
    current.speechSince = 0;
    current.loudSince = 0;
  }

  function send(current: Session) {
    const recorder = current.recorder;
    if (recorder?.state === 'recording') {
      toSend.current.add(recorder);
      recorder.stop();
    }
    current.recorder = null;
    current.speechSince = 0;
    current.loudSince = 0;
    record(current);
  }

  function tick(current: Session, analyser: AnalyserNode, samples: Float32Array<ArrayBuffer>) {
    const now = Date.now();
    if (finishSpeaking.current) current.lastActivity = now;
    if (!current.recorder) record(current);

    analyser.getFloatTimeDomainData(samples);
    const loudness = Math.sqrt(samples.reduce((sum, s) => sum + s * s, 0) / samples.length);
    // The noise floor drops at once and rises slowly.
    current.noise =
      loudness < current.noise ? loudness : current.noise + (loudness - current.noise) * 0.002;
    const speakingNow = finishSpeaking.current !== null;
    const loud =
      loudness > Math.max(MIN_LOUDNESS, current.noise * 3) * (speakingNow ? 1.5 : 1);
    if (loud) current.lastSound = now;

    if (current.speechSince) {
      current.lastActivity = now;
      if (now - current.lastSound > PAUSE_MS || now - current.speechSince > MAX_UTTERANCE_MS) {
        setHearing(false);
        send(current);
      }
      return;
    }

    if (loud) current.loudSince ||= now;
    else if (now - current.lastSound > 150) current.loudSince = 0;

    if (current.loudSince && now - current.loudSince >= (speakingNow ? INTERRUPT_MS : START_MS)) {
      current.speechSince = now;
      current.lastActivity = now;
      setHearing(true);
      stopSpeaking(); // you talked over the reply
    } else if (now - current.lastActivity > IDLE_MS) {
      latest.current.onIdle();
    } else if (!current.loudSince && now - current.recordingSince > RESTART_MS) {
      discard(current);
      record(current);
    }
  }

  async function start() {
    if (activeRef.current) return;
    activeRef.current = true;
    const mine = ++generation.current;
    setActive(true);
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      const context = (audioContext.current ??= new AudioContext());
      await context.resume();
      if (mine !== generation.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const source = context.createMediaStreamSource(stream);
      const analyser = context.createAnalyser();
      source.connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      const current: Session = {
        stream,
        source,
        timer: 0,
        recorder: null,
        recordingSince: 0,
        loudSince: 0,
        speechSince: 0,
        lastSound: 0,
        lastActivity: Date.now(),
        noise: MIN_LOUDNESS / 3,
      };
      record(current);
      current.timer = window.setInterval(() => tick(current, analyser, samples), TICK_MS);
      session.current = current;
    } catch (e) {
      console.error(e);
      stream?.getTracks().forEach((track) => track.stop());
      if (mine !== generation.current) return;
      end();
      latest.current.onError(microphoneProblem(e));
    }
  }

  // Throws away what is being recorded, for example when a message is typed instead.
  function dropRecording() {
    if (session.current) {
      discard(session.current);
      setHearing(false);
    }
  }

  // Reads the text aloud, reporting how many of its characters have been spoken so far.
  const speak = useCallback(
    (text: string, onProgress: (characters: number) => void) => {
      stopSpeaking();
      // Never start talking while you are.
      if (session.current?.speechSince) return onProgress(text.length);

      let audio: HTMLAudioElement | undefined;
      let frame = 0;
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        cancelAnimationFrame(frame);
        audio?.pause();
        finishSpeaking.current = null;
        setSpeaking(false);
        onProgress(text.length);
      };
      finishSpeaking.current = finish;
      setSpeaking(true);

      void (async () => {
        try {
          const res = await fetch('/api/speech/speak', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error);
          if (done) return; // interrupted while the audio was on its way

          const startTimes = data.startTimes as number[];
          const playing = new Audio(`data:audio/mpeg;base64,${data.audio}`);
          audio = playing;
          let spoken = 0;
          const follow = () => {
            if (done) return;
            while (spoken < startTimes.length && startTimes[spoken] <= playing.currentTime) {
              spoken++;
            }
            onProgress(spoken);
            frame = requestAnimationFrame(follow);
          };
          playing.onended = finish;
          await playing.play();
          follow();
        } catch (e) {
          if (done) return;
          finish();
          latest.current.onError(e instanceof Error ? e.message : 'Could not play the reply.');
        }
      })();
    },
    [stopSpeaking]
  );

  useEffect(
    () => () => {
      end();
      void audioContext.current?.close();
      audioContext.current = null;
    },
    [end]
  );

  return {
    active,
    activeRef,
    hearing,
    speaking,
    transcribing: pending > 0,
    start,
    end,
    dropRecording,
    stopSpeaking,
    speak,
  };
}
