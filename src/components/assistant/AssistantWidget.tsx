'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Bot, X } from 'lucide-react';
import { AssistantChat } from '@/components/assistant/AssistantChat';

const HINT_SEEN = 'assistant-hint-seen'; // the wiggle plays once per visit
const HINT_DELAY_MS = 3000;

// The floating assistant button. The chat stays while the visitor moves between pages.
export function AssistantWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false);
  const [hint, setHint] = useState(false);

  // On the homepage, the button wiggles after a moment.
  useEffect(() => {
    if (pathname !== '/' || used || sessionStorage.getItem(HINT_SEEN)) return;
    const timer = window.setTimeout(() => {
      sessionStorage.setItem(HINT_SEEN, '1');
      setHint(true);
    }, HINT_DELAY_MS);
    return () => {
      window.clearTimeout(timer);
      setHint(false);
    };
  }, [pathname, used]);
  // The assistant has its own page, and hosts managing workshops do not need it.
  if (pathname === '/assistant' || pathname.startsWith('/admin')) return null;

  function toggle() {
    setUsed(true);
    setHint(false);
    setOpen((value) => !value);
  }

  // On a phone the panel covers the page, so following a link closes it.
  function closeOnLink(e: React.MouseEvent) {
    const link = (e.target as HTMLElement).closest('a');
    if (link && link.target !== '_blank' && window.innerWidth < 640) setOpen(false);
  }

  return (
    <>
      {used && (
        <div
          role="dialog"
          aria-label="Booking assistant"
          onClick={closeOnLink}
          onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
          className={`fixed bottom-24 right-4 z-40 h-[min(600px,calc(100dvh-7rem))] sm:bottom-28 sm:right-8 sm:h-[min(600px,calc(100dvh-8rem))] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-blush-border bg-white shadow-xl ${
            open ? 'flex' : 'hidden'
          }`}
        >
          <AssistantChat panel open={open} />
        </div>
      )}
      <button
        type="button"
        onClick={toggle}
        aria-label={open ? 'Close booking assistant' : 'Open booking assistant'}
        aria-expanded={open}
        className={`fixed bottom-6 right-5 z-40 sm:bottom-8 sm:right-8 flex h-14 w-14 items-center justify-center rounded-full bg-kiln text-white shadow-lg transition-colors hover:bg-kiln-hover ${
          hint ? 'kc-wiggle' : ''
        }`}
      >
        {open ? <X className="h-6 w-6" /> : <Bot className="h-7 w-7" />}
      </button>
    </>
  );
}
