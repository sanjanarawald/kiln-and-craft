'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { DEMO_ADMIN_EMAIL, useAppStore } from '@/lib/store';

// Shows the admin pages only to admins. Everyone else gets a sign-in or a refusal.
export function AdminGate({ children }: { children: React.ReactNode }) {
  const { currentUser, isAdmin, accessReady, signIn, signOut, isLiveFirebase } = useAppStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!accessReady) {
    return <div className="min-h-screen p-24 text-center text-ink-muted">Checking access…</div>;
  }
  if (isAdmin) return <>{children}</>;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await signIn(email, password);
    } catch {
      setError('Email or password is incorrect.');
    }
    setPassword('');
    setBusy(false);
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-blush/55 px-5 py-14 sm:px-8">
      <div className="mx-auto max-w-[440px] rounded-2xl border border-blush-border bg-white p-7 shadow-card sm:p-8">
        <ShieldCheck className="h-7 w-7 text-kiln" />
        {currentUser ? (
          <>
            <h1 className="mt-4 font-serif text-[30px] font-semibold tracking-tight text-ink">
              Admins only
            </h1>
            <p className="mt-2 text-[13px] leading-relaxed text-ink-body">
              {currentUser.email} does not have admin access. Sign out to use an admin account.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <button type="button" onClick={signOut} className="kc-btn-primary">
                Sign out
              </button>
              <Link href="/" className="kc-btn-outline">
                Back to home
              </Link>
            </div>
          </>
        ) : (
          <>
            <h1 className="mt-4 font-serif text-[30px] font-semibold tracking-tight text-ink">
              Admin sign in
            </h1>
            <p className="mt-1 text-[13px] text-ink-body">
              Sign in with an admin account to manage workshops.
            </p>
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="admin-email" className="mb-1 block text-[12px] font-semibold text-ink">
                  Admin email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="kc-input"
                />
              </div>
              <div>
                <label htmlFor="admin-password" className="mb-1 block text-[12px] font-semibold text-ink">
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete="current-password"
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
                Sign in
              </button>
            </form>
            {!isLiveFirebase && (
              <button
                type="button"
                onClick={() => signIn(DEMO_ADMIN_EMAIL, '')}
                className="kc-btn-outline mt-4 w-full"
              >
                Use the demo admin
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
