'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useRef, useEffect } from 'react';
import { Heart, LogIn, LogOut, LayoutDashboard, Ticket, UserRound } from 'lucide-react';
import { useAppStore } from '@/lib/store';

export function Navbar() {
  const pathname = usePathname();
  const { currentUser, isAdmin, signOut, syncError } = useAppStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const navLinkClass = (active: boolean) =>
    `py-1 text-[15px] transition-colors ${
      active ? 'font-medium text-kiln' : 'text-ink-muted hover:text-ink'
    }`;

  const menuItemClass =
    'flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-ink-body hover:bg-blush hover:text-kiln';

  return (
    <header className="sticky top-0 z-40 border-b border-blush-border/70 bg-white/95 backdrop-blur-sm">
      {/* Equal side columns keep the nav centered; on small screens it wraps to its own row. */}
      <div className="mx-auto grid max-w-[calc(50%+680px)] grid-cols-[1fr_auto] items-center px-5 pt-2 sm:grid-cols-[1fr_auto_1fr] sm:px-12 sm:pt-2.5">
        <Link
          href="/"
          className="flex h-[68px] items-center justify-self-start font-serif text-[22px] font-bold tracking-tight text-kiln transition-opacity hover:opacity-85"
        >
          <span>
            Kiln <span className="italic font-normal">&amp;</span> Craft
          </span>
        </Link>

        <nav className="order-last col-span-2 flex items-center justify-center gap-6 pb-2 sm:order-none sm:col-span-1 sm:pb-0">
          <Link
            href="/discover"
            className={navLinkClass(
              pathname === '/discover' || pathname.startsWith('/events/')
            )}
          >
            Discover
          </Link>
          <Link href="/#how-it-works" className={navLinkClass(false)}>
            How it works
          </Link>
          <Link href="/saved" className={navLinkClass(pathname === '/saved')}>
            Saved
          </Link>
        </nav>

        <div className="flex items-center gap-4 justify-self-end sm:gap-5">
          {!currentUser && (
            <>
              <Link
                href="/auth?mode=signup"
                className="text-[15px] font-medium text-kiln transition-colors hover:text-kiln-hover"
              >
                Sign up
              </Link>
              <Link
                href="/auth?mode=signin"
                className="text-[15px] font-medium text-ink transition-colors hover:text-kiln"
              >
                Sign in
              </Link>
            </>
          )}

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Profile menu"
              aria-expanded={menuOpen}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-blush-border bg-blush text-ink transition-colors hover:border-kiln/40 hover:text-kiln"
            >
              <UserRound className="h-4 w-4" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-52 overflow-hidden rounded-xl border border-blush-border bg-white py-1.5 shadow-card-hover">
                {currentUser && (
                  <div className="border-b border-blush-border/70 px-3.5 py-2">
                    <p className="truncate text-[13px] font-medium text-ink">
                      {currentUser.name}
                    </p>
                  </div>
                )}
                {isAdmin && (
                  <Link href="/admin" onClick={() => setMenuOpen(false)} className={menuItemClass}>
                    <LayoutDashboard className="h-3.5 w-3.5" />
                    Admin Panel
                  </Link>
                )}
                <Link href="/saved" onClick={() => setMenuOpen(false)} className={menuItemClass}>
                  <Heart className="h-3.5 w-3.5" />
                  Saved workshops
                </Link>
                <Link href="/bookings" onClick={() => setMenuOpen(false)} className={menuItemClass}>
                  <Ticket className="h-3.5 w-3.5" />
                  My Bookings
                </Link>
                {!currentUser && (
                  <Link href="/auth" onClick={() => setMenuOpen(false)} className={menuItemClass}>
                    <LogIn className="h-3.5 w-3.5" />
                    Sign in
                  </Link>
                )}
                {currentUser && (
                  <button
                    type="button"
                    onClick={() => {
                      signOut();
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 border-t border-blush-border/70 px-3.5 py-2 text-left text-[13px] text-ink-muted hover:bg-blush hover:text-kiln"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      {syncError && (
        <p role="alert" className="bg-kiln-tint px-5 py-1.5 text-center text-[12.5px] text-kiln">
          {syncError}
        </p>
      )}
    </header>
  );
}
