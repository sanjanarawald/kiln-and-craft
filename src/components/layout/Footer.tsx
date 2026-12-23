'use client';

import Link from 'next/link';
import { useAppStore } from '@/lib/store';

const linkClass = 'transition-colors hover:text-kiln';
const titleClass = 'font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink';

export function Footer() {
  const { categories, currentUser, isAdmin } = useAppStore();

  return (
    <footer className="border-t border-blush-border bg-white">
      <div className="mx-auto grid max-w-[1060px] gap-8 px-5 py-12 text-[12.5px] text-ink-muted sm:grid-cols-[2fr_1fr_1fr] sm:px-8">
        <div>
          <Link href="/" className="font-serif text-[18px] font-semibold tracking-tight text-kiln">
            Kiln <span className="italic font-normal">&amp;</span> Craft
          </Link>
          <p className="mt-2 max-w-xs leading-relaxed">
            Small-group workshops in pottery, clay, painting, printmaking, textiles and woodcraft,
            hosted by independent studios.
          </p>
        </div>

        <nav aria-label="Crafts">
          <p className={titleClass}>Crafts</p>
          <ul className="mt-3 space-y-2">
            {categories
              .filter((c) => c.active)
              .map((c) => (
                <li key={c.id}>
                  <Link href={`/discover?category=${encodeURIComponent(c.name)}`} className={linkClass}>
                    {c.name}
                  </Link>
                </li>
              ))}
          </ul>
        </nav>

        <nav aria-label="Account">
          <p className={titleClass}>Explore</p>
          <ul className="mt-3 space-y-2">
            <li>
              <Link href="/discover" className={linkClass}>
                All workshops
              </Link>
            </li>
            <li>
              <Link href="/saved" className={linkClass}>
                Saved workshops
              </Link>
            </li>
            <li>
              <Link href="/bookings" className={linkClass}>
                My Bookings
              </Link>
            </li>
            {isAdmin && (
              <li>
                <Link href="/admin" className={linkClass}>
                  Admin Panel
                </Link>
              </li>
            )}
            {!currentUser && (
              <li>
                <Link href="/auth?mode=signup" className={linkClass}>
                  Sign up
                </Link>
              </li>
            )}
          </ul>
        </nav>
      </div>
      <p className="border-t border-blush-border/70 px-5 py-4 text-center text-[11.5px] text-ink-subtle">
        © {new Date().getFullYear()} Kiln &amp; Craft
      </p>
    </footer>
  );
}
