'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAppStore } from '@/lib/store';
import type { UserRole } from '@/lib/types';

function AuthFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialMode = searchParams.get('mode') === 'signup' ? 'signup' : 'signin';

  const { signIn, signUp, isLiveFirebase } = useAppStore();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      // Every account can both book and host, so there is no type to choose.
      if (mode === 'signup') await signUp(name || 'Maker', email, password, 'host');
      else await signIn(email, password);
      router.push('/discover');
    } catch (err) {
      const code = (err as { code?: string }).code ?? '';
      setError(
        code === 'auth/email-already-in-use'
          ? 'That email already has an account. Sign in instead.'
          : code === 'auth/weak-password'
            ? 'Use a password of at least 6 characters.'
            : code === 'auth/invalid-credential'
              ? 'Email or password is incorrect.'
              : `Something went wrong${code ? ` (${code})` : ''}. Please try again.`
      );
      setBusy(false);
    }
  }
  function quickDemo(demoRole: UserRole) {
    if (demoRole === 'host') {
      signIn('maya@hearthstoneclay.com', '', 'host', 'Maya Lin');
      router.push('/host');
    } else {
      signIn('elena@example.com', '', 'attendee', 'Elena Vance');
      router.push('/discover');
    }
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-blush/55 px-5 py-14 sm:px-8">
      <div className="mx-auto max-w-[440px] rounded-2xl border border-blush-border bg-white p-7 shadow-card sm:p-8">
        <Link href="/" className="font-serif text-[20px] font-semibold text-kiln">
          Kiln <span className="italic font-normal">&amp;</span> Craft
        </Link>

        <h1 className="mt-4 font-serif text-[30px] font-semibold tracking-tight text-ink">
          {mode === 'signin' ? 'Welcome back' : 'Join the studio'}
        </h1>
        <p className="mt-1 text-[13px] text-ink-body">
          {mode === 'signin'
            ? 'Sign in to manage bookings or host workshops.'
            : 'Create an account to reserve seats or teach your craft.'}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-ink">
                Full name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Elena Vance"
                className="kc-input"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-[12px] font-semibold text-ink">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="kc-input"
            />
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-semibold text-ink">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="kc-input"
            />
          </div>

          {error && (
            <p role="alert" className="text-[12.5px] text-kiln">
              {error}
            </p>
          )}

          <button type="submit" disabled={busy} className="kc-btn-primary w-full py-3 font-semibold">
            {mode === 'signin' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <div hidden={isLiveFirebase} className="mt-6 border-t border-blush-border pt-5">
          <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
            Quick Demo Access
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => quickDemo('attendee')}
              className="kc-btn-outline px-3 py-1.5 text-[11.5px]"
            >
              Attendee
            </button>
            <button
              type="button"
              onClick={() => quickDemo('host')}
              className="kc-btn-outline px-3 py-1.5 text-[11.5px]"
            >
              Host (Maya Lin)
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-[12.5px] text-ink-muted">
          {mode === 'signin' ? (
            <>
              New to Kiln &amp; Craft?{' '}
              <button
                type="button"
                onClick={() => setMode('signup')}
                className="font-medium text-kiln hover:underline"
              >
                Sign up
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => setMode('signin')}
                className="font-medium text-kiln hover:underline"
              >
                Sign in
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-blush/55" />}>
      <AuthFormContent />
    </Suspense>
  );
}
