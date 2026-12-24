'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { useAppStore } from '@/lib/store';

// Signed-in Admins go straight to the panel; everyone else signs up or signs in first.
export function AdminGate({ children }: { children: React.ReactNode }) {
  const { isAdmin, accessReady, signUpAdmin, signInAdmin } = useAppStore();
  const [signingIn, setSigningIn] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!accessReady) {
    return <div className="min-h-screen p-24 text-center text-ink-muted">Checking access…</div>;
  }
  // Waiting for "busy" stops the panel flashing up during a sign-up that gets refused.
  if (isAdmin && !busy) return <>{children}</>;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await (signingIn ? signInAdmin : signUpAdmin)(email.trim(), password);
      setEmail('');
    } catch (err) {
      console.error(err);
      const code = (err as { code?: string }).code ?? '';
      setError(
        code === 'auth/invalid-credential' || code === 'auth/wrong-password'
          ? 'Email or password is incorrect.'
          : code === 'kc/admin-exists' || code === 'kc/email-in-use'
            ? 'Account already exists. Sign in instead.'
            : code === 'kc/not-admin'
              ? 'This account is not an Admin yet. Sign up as an Admin first.'
              : code === 'auth/weak-password'
                ? 'Use a password of at least 6 characters.'
                : code === 'permission-denied'
                  ? 'The database refused this. Its security rules may need publishing.'
                  : 'Something went wrong. Please try again.'
      );
    }
    setPassword('');
    setBusy(false);
  }

  const labelClass = 'mb-1 block text-[12px] font-semibold text-ink';

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-blush/55 px-5 py-14 sm:px-8">
      <div className="mx-auto max-w-[440px] rounded-2xl border border-blush-border bg-white p-7 shadow-card sm:p-8">
        <ShieldCheck className="h-7 w-7 text-kiln" />
        <h1 className="mt-4 font-serif text-[30px] font-semibold tracking-tight text-ink">
          {signingIn ? 'Admin sign in' : 'Sign up as an Admin'}
        </h1>
        <p className="mt-1 text-[13px] leading-relaxed text-ink-body">
          {signingIn
            ? 'Enter your email and password to open the Admin Panel.'
            : 'Enter your email and password. You only need to sign up once.'}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-email" className={labelClass}>
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="kc-input"
            />
          </div>
          <div>
            <label htmlFor="admin-password" className={labelClass}>
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="kc-input"
            />
          </div>
          {error && (
            <p role="alert" className="text-[12.5px] text-kiln">
              {error}
            </p>
          )}
          <button type="submit" disabled={busy} className="kc-btn-primary w-full py-3 font-semibold">
            {signingIn ? 'Sign in' : 'Sign up as Admin'}
          </button>
        </form>

        <p className="mt-4 text-center text-[12.5px] text-ink-muted">
          {signingIn ? 'New here? ' : 'Already an Admin? '}
          <button
            type="button"
            onClick={() => {
              setSigningIn(!signingIn);
              setError('');
              setPassword('');
            }}
            className="font-medium text-kiln hover:underline"
          >
            {signingIn ? 'Sign up as Admin' : 'Sign in instead'}
          </button>
        </p>
        <p className="mt-2 text-center text-[12.5px] text-ink-muted">
          <Link href="/" className="hover:text-kiln">
            Not now
          </Link>
        </p>
      </div>
    </div>
  );
}
