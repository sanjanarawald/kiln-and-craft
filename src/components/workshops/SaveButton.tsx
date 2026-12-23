'use client';

import { useRouter } from 'next/navigation';
import { Heart } from 'lucide-react';
import { useAppStore } from '@/lib/store';

export function SaveButton({ eventId, withLabel = false }: { eventId: string; withLabel?: boolean }) {
  const router = useRouter();
  const { currentUser, savedIds, toggleSaved } = useAppStore();
  const saved = savedIds.includes(eventId);

  return (
    <button
      type="button"
      // Saving needs an account, so visitors are sent to sign in first.
      onClick={() => (currentUser ? toggleSaved(eventId) : router.push('/auth'))}
      aria-pressed={saved}
      aria-label={saved ? 'Remove from saved workshops' : 'Save workshop'}
      className={`relative z-10 inline-flex items-center gap-1.5 rounded-full border bg-white text-[12px] font-medium transition-colors hover:border-kiln/40 hover:text-kiln ${
        saved ? 'border-kiln/40 text-kiln' : 'border-blush-border text-ink-muted'
      } ${withLabel ? 'px-3.5 py-1.5' : 'p-2'}`}
    >
      <Heart className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`} />
      {withLabel && (saved ? 'Saved' : 'Save')}
    </button>
  );
}
