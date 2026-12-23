import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t border-blush-border bg-white">
      <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-4 px-5 py-8 sm:flex-row sm:items-center sm:px-8">
        <Link
          href="/"
          className="font-serif text-[16px] font-semibold tracking-tight text-kiln"
        >
          Kiln <span className="italic font-normal">&amp;</span> Craft
        </Link>

        <div className="flex flex-wrap items-center gap-6 text-[12.5px] text-ink-muted">
          <Link href="/create" className="transition-colors hover:text-kiln">
            Create
          </Link>
          <Link href="/discover" className="transition-colors hover:text-kiln">
            Discover
          </Link>
          <Link href="/bookings" className="transition-colors hover:text-kiln">
            My Bookings
          </Link>
          <Link href="/host" className="transition-colors hover:text-kiln">
            Host Panel
          </Link>
          <Link href="/auth?mode=signup" className="transition-colors hover:text-kiln">
            Sign up
          </Link>
        </div>
      </div>
    </footer>
  );
}
