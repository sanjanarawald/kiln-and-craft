'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { MessageCircle, X } from 'lucide-react';
import { AssistantChat } from '@/components/assistant/AssistantChat';

// The floating assistant button. The chat stays while the visitor moves between pages.
export function AssistantWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false);
  // The assistant has its own page, and hosts managing workshops do not need it.
  if (pathname === '/assistant' || pathname.startsWith('/admin')) return null;

  function toggle() {
    setUsed(true);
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
          className={`fixed bottom-24 right-4 z-40 h-[min(600px,calc(100dvh-7rem))] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-blush-border bg-white shadow-xl ${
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
        className="fixed bottom-5 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-kiln text-white shadow-lg transition-colors hover:bg-kiln-hover"
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
      </button>
    </>
  );
}
