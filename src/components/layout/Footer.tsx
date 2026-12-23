'use client';

import Link from 'next/link';
import { useAppStore } from '@/lib/store';

const linkClass = 'transition-colors hover:text-kiln';
const titleClass = 'font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink';

// Account pages use the compact form, so the footer does not crowd out a short list.
export function Footer({ compact = false }: { compact?: boolean }) {
  const { categories, currentUser, isAdmin } = useAppStore();

  const explore = [
    { href: '/discover', label: 'All workshops' },
    { href: '/calendar', label: 'Calendar' },
  ];
  const account = currentUser
    ? [
        { href: '/bookings', label: 'My Bookings' },
        { href: '/admin', label: isAdmin ? 'Admin Panel' : 'Become an Admin' },
      ]
    : [
        { href: '/auth?mode=signin', label: 'Sign in' },
        { href: '/auth?mode=signup', label: 'Sign up' },
        { href: '/bookings', label: 'My Bookings' },
      ];

  if (compact) {
    return (
      <footer className="border-t border-blush-border bg-white text-[12px] text-ink-muted">
        <div className="mx-auto flex max-w-[calc(50%+680px)] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-4 sm:px-12">
          <p>
            © {new Date().getFullYear()} Kiln &amp; Craft
          </p>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
            {explore.map((link) => (
              <Link key={link.href} href={link.href} className={linkClass}>
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </footer>
    );
  }

  return (
    <footer className="border-t border-blush-border bg-white text-[13px] text-ink-muted">
      {/* Same width and side padding as the header, so their edges line up. */}
      <div className="mx-auto max-w-[calc(50%+680px)] px-5 sm:px-12">
        <div className="grid grid-cols-2 gap-x-8 gap-y-8 py-10 md:grid-cols-[2fr_1.4fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="font-serif text-[20px] font-bold tracking-tight text-kiln">
              Kiln <span className="italic font-normal">&amp;</span> Craft
            </Link>
            <p className="mt-2 max-w-[280px] leading-relaxed">
              Small-group craft workshops hosted by independent studios.
            </p>
          </div>

          <nav aria-label="Crafts" className="col-span-2 sm:col-span-1">
            <p className={titleClass}>Crafts</p>
            <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2">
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

          {[
            { title: 'Explore', links: explore },
            { title: 'Account', links: account },
          ].map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <p className={titleClass}>{group.title}</p>
              <ul className="mt-3 space-y-2">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={linkClass}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <p className="border-t border-blush-border/70 py-4 text-[11.5px] text-ink-subtle">
          © {new Date().getFullYear()} Kiln &amp; Craft
        </p>
      </div>
    </footer>
  );
}
