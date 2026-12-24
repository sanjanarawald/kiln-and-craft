'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { isFirebaseConfigured } from './firebase';
import { describeSyncError } from './syncError';
import * as cloud from './cloud';
import {
  SEED_BOOKINGS,
  SEED_CATEGORIES,
  SEED_EVENTS,
  SEED_EXPENSES,
  SEED_HOSTS,
} from './seed-data';
import { generateTicketCode, slugify } from './format';
import { NO_PHOTO } from './images';
import type {
  Booking,
  Category,
  EventMedia,
  EventStatus,
  Expense,
  HostProfileSummary,
  PreviousEdition,
  SeriesAlert,
  UserProfile,
  WorkshopEvent,
} from './types';

const STORAGE_KEY = 'kiln_and_craft_state_v1';
const PLATFORM_FEE_RATE = 0.08;
// Demo mode only. It guards sample data kept in the visitor's own browser.
export const DEMO_ADMIN_EMAIL = 'admin@kilnandcraft.demo';
const DEMO_ADMIN_ID = 'host-maya'; // owns the sample workshops

interface PersistedState {
  events: WorkshopEvent[];
  bookings: Booking[];
  categories: Category[];
  expenses: Expense[];
  hosts: HostProfileSummary[];
  alerts: SeriesAlert[];
  currentUser: UserProfile | null;
  saved?: Record<string, string[]>; // demo mode: saved workshop ids for each user
  adminIds?: string[]; // demo mode: accounts that signed up as an Admin
}

export interface CreateEventInput {
  title: string;
  category: string;
  categories?: string[];
  tags: string[];
  previousEditions?: PreviousEdition[];
  skillLevel: 'Beginner' | 'Intermediate' | 'All Levels';
  dateDisplay: string;
  timeRangeDisplay: string;
  fullDateDisplay: string;
  startAtIso: string;
  endAtIso: string;
  hostStudio: string;
  hostName: string;
  venueName: string;
  address: string;
  district: string;
  city: string;
  price: number;
  capacity: number;
  costPerEvent: number;
  costPerAttendee: number;
  shortDescription: string;
  description: string;
  includedItems: string[];
  coverImage: string;
  locationPhotos?: EventMedia[];
  locationPhotoUrl?: string;
  locationPhotoCaption?: string;
  seriesId?: string;
  status?: EventStatus;
}

export interface BookEventInput {
  eventId: string;
  attendeeName: string;
  attendeeEmail: string;
  seats: number;
}

interface AppContextValue {
  hydrated: boolean;
  isLiveFirebase: boolean;
  events: WorkshopEvent[];
  bookings: Booking[];
  categories: Category[];
  expenses: Expense[];
  alerts: SeriesAlert[];
  currentUser: UserProfile | null;

  isAdmin: boolean; // has signed up as an Admin
  signUpAdmin: (email: string, password: string) => Promise<void>;
  signInAdmin: (email: string, password: string) => Promise<void>;
  accessReady: boolean; // false while we are still finding out who this is
  savedIds: string[];
  toggleSaved: (eventId: string) => void;

  syncError: string;
  dismissSyncError: () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => void;

  createEvent: (input: CreateEventInput) => Promise<WorkshopEvent>;
  updateEvent: (id: string, patch: Partial<WorkshopEvent>) => void;
  // Pass photos only when the Admin changed them.
  editEvent: (id: string, patch: Partial<WorkshopEvent>, photos: EventMedia[] | null) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;
  addPostEventRecap: (eventId: string, summary: string, photos: EventMedia[]) => Promise<void>;

  bookEvent: (
    input: BookEventInput
  ) => Promise<{ ok: true; booking: Booking } | { ok: false; error: string }>;
  cancelBooking: (bookingId: string) => void;

  addExpense: (input: Omit<Expense, 'id' | 'createdAt'>) => void;
  deleteExpense: (expenseId: string) => void;

  subscribeSeriesAlert: (eventId: string, email: string) => { ok: boolean; message: string };
}

const DEFAULT_STATE: PersistedState = {
  events: SEED_EVENTS,
  bookings: SEED_BOOKINGS,
  categories: SEED_CATEGORIES,
  expenses: SEED_EXPENSES,
  hosts: SEED_HOSTS,
  alerts: [],
  currentUser: null,
};

// With Firebase connected, nothing is pre-filled: only real records are shown.
const LIVE_STATE: PersistedState = {
  ...DEFAULT_STATE,
  events: [],
  bookings: [],
  expenses: [],
  hosts: [],
};

// Small copy of the cover, so listing cards stay quick to load.
async function makeThumbnail(dataUrl: string): Promise<string> {
  const bitmap = await createImageBitmap(await (await fetch(dataUrl)).blob());
  const scale = Math.min(1, 500 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.7);
}

const NONE: string[] = [];

const AppContext = createContext<AppContextValue | null>(null);

function saveToStorage(state: PersistedState) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(
    isFirebaseConfigured ? LIVE_STATE : DEFAULT_STATE
  );
  const [hydrated, setHydrated] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [syncError, setSyncError] = useState('');
  const [liveSaved, setLiveSaved] = useState<string[]>([]);
  const [adminCheck, setAdminCheck] = useState<{ uid: string; value: boolean } | null>(null);

  const report = useCallback((e: unknown, action: 'load' | 'save' = 'save') => {
    console.error(e);
    setSyncError(describeSyncError(e, action));
  }, []);
  const dismissSyncError = useCallback(() => setSyncError(''), []);

  // Demo mode: restore from localStorage
  useEffect(() => {
    if (isFirebaseConfigured) return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        setState({
          events: Array.isArray(parsed.events) && parsed.events.length > 0 ? parsed.events : SEED_EVENTS,
          bookings: Array.isArray(parsed.bookings) ? parsed.bookings : SEED_BOOKINGS,
          categories:
            Array.isArray(parsed.categories) && parsed.categories.length > 0
              ? parsed.categories
              : SEED_CATEGORIES,
          expenses: Array.isArray(parsed.expenses) ? parsed.expenses : SEED_EXPENSES,
          hosts: Array.isArray(parsed.hosts) && parsed.hosts.length > 0 ? parsed.hosts : SEED_HOSTS,
          alerts: Array.isArray(parsed.alerts) ? parsed.alerts : [],
          saved: parsed.saved ?? {},
          adminIds: parsed.adminIds ?? [],
          // Sessions saved before the admin role was removed are signed out.
          currentUser:
            (parsed.currentUser?.role as string) === 'admin' ? null : parsed.currentUser ?? null,
        });
      }
    } catch {
      // Fallback to default seed data
    } finally {
      setHydrated(true);
    }
  }, []);

  // Live mode: who is signed in, then the records they may see
  useEffect(() => {
    if (!isFirebaseConfigured) return;
    return cloud.watchUser((user) => {
      setState((prev) => {
        const same = prev.currentUser?.id === user?.id;
        return {
          ...prev,
          currentUser: user,
          bookings: same ? prev.bookings : [],
          expenses: same ? prev.expenses : [],
        };
      });
      setAuthReady(true);
    }, (e) => report(e, 'load'));
  }, [report]);

  const uid = state.currentUser?.id;
  // A warning belongs to the account that saw it. Declared before the listeners below.
  useEffect(() => setSyncError(''), [uid]);

  // Signing out cuts off private reads before they are unsubscribed, so those are ignored.
  const readFailed = useCallback(
    (e: unknown) => {
      if (cloud.currentUid() === uid) report(e, 'load');
    },
    [uid, report]
  );
  useEffect(() => {
    setLiveSaved([]);
    setAdminCheck(null);
    if (!isFirebaseConfigured || !uid) return;
    const stops = [
      cloud.watchAdmin(uid, (value) => setAdminCheck({ uid, value })),
      cloud.watchSaved(uid, setLiveSaved, readFailed),
    ];
    return () => stops.forEach((stop) => stop());
  }, [uid, readFailed]);

  const currentUser = state.currentUser;
  const isAdmin = isFirebaseConfigured
    ? Boolean(uid) && adminCheck?.uid === uid && adminCheck?.value === true
    : uid === DEMO_ADMIN_ID || Boolean(uid && state.adminIds?.includes(uid));
  const accessReady = isFirebaseConfigured
    ? authReady && (!uid || adminCheck?.uid === uid)
    : hydrated;
  const savedIds = isFirebaseConfigured ? liveSaved : (uid && state.saved?.[uid]) || NONE;

  useEffect(() => {
    if (!isFirebaseConfigured || !authReady) return;
    const stops = [
      cloud.watchEvents(
        uid,
        (events) => {
          setState((prev) => ({ ...prev, events }));
          setHydrated(true);
        },
        (e) => {
          setHydrated(true);
          readFailed(e);
        }
      ),
    ];
    if (uid) {
      stops.push(
        cloud.watchBookings(uid, (bookings) => setState((prev) => ({ ...prev, bookings })), readFailed),
        cloud.watchExpenses(uid, (expenses) => setState((prev) => ({ ...prev, expenses })), readFailed)
      );
    }
    return () => stops.forEach((stop) => stop());
  }, [authReady, uid, readFailed]);

  // The database rules are the real protection; this stops the screen acting as if it worked.
  // Pass a workshop id to also require that it belongs to this Admin.
  const assertAdmin = useCallback(
    (eventId?: string) => {
      if (!isAdmin) throw new Error('Only an Admin can do this.');
      if (eventId && state.events.find((e) => e.id === eventId)?.hostId !== uid) {
        throw new Error('You can only change your own workshops.');
      }
    },
    [isAdmin, state.events, uid]
  );

  const commit = useCallback((updater: (prev: PersistedState) => PersistedState) => {
    setState((prev) => {
      const next = updater(prev);
      if (!isFirebaseConfigured) saveToStorage(next);
      return next;
    });
  }, []);

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (isFirebaseConfigured) return cloud.logIn(email, password);
      // Demo mode has no account records, so the address decides who this is.
      const address = email.trim().toLowerCase();
      const isDemoAdmin = address === DEMO_ADMIN_EMAIL;
      const user: UserProfile = {
        id: isDemoAdmin ? DEMO_ADMIN_ID : `usr-${address}`,
        name: isDemoAdmin ? 'Maya Lin' : address.split('@')[0] || 'Maker',
        email: address,
        role: 'attendee',
        studioName: isDemoAdmin ? 'Hearthstone Clay Studio' : undefined,
        createdAt: new Date().toISOString(),
      };
      commit((prev) => ({ ...prev, currentUser: user }));
    },
    [commit]
  );

  const signUp = useCallback(
    async (name: string, email: string, password: string) => {
      if (isFirebaseConfigured) return cloud.register(name, email, password);
      const address = email.trim().toLowerCase();
      const user: UserProfile = {
        id: `usr-${address}`,
        name,
        email: address,
        role: 'attendee',
        createdAt: new Date().toISOString(),
      };
      commit((prev) => ({ ...prev, currentUser: user }));
    },
    [commit]
  );

  const signUpAdmin = useCallback(
    async (email: string, password: string) => {
      if (isFirebaseConfigured) return cloud.signUpAdmin(email, password);
      const address = email.trim().toLowerCase();
      const id = address === DEMO_ADMIN_EMAIL ? DEMO_ADMIN_ID : `usr-${address}`;
      if (id === DEMO_ADMIN_ID || state.adminIds?.includes(id)) {
        throw Object.assign(new Error('Already an Admin'), { code: 'kc/admin-exists' });
      }
      await signIn(email, password);
      commit((prev) => ({ ...prev, adminIds: [...new Set([...(prev.adminIds ?? []), id])] }));
    },
    [commit, signIn, state.adminIds]
  );

  const signInAdmin = useCallback(
    async (email: string, password: string) => {
      if (isFirebaseConfigured) return cloud.signInAdmin(email, password);
      await signIn(email, password);
      const address = email.trim().toLowerCase();
      const id = address === DEMO_ADMIN_EMAIL ? DEMO_ADMIN_ID : `usr-${address}`;
      if (id !== DEMO_ADMIN_ID && !state.adminIds?.includes(id)) {
        throw Object.assign(new Error('Not an Admin'), { code: 'kc/not-admin' });
      }
    },
    [signIn, state.adminIds]
  );

  const toggleSaved = useCallback(
    (eventId: string) => {
      if (!uid) return;
      const saved = !savedIds.includes(eventId);
      if (isFirebaseConfigured) {
        cloud.setSaved(uid, eventId, saved).catch(report);
        return;
      }
      commit((prev) => {
        const mine = prev.saved?.[uid] ?? [];
        const next = saved ? [...mine, eventId] : mine.filter((id) => id !== eventId);
        return { ...prev, saved: { ...prev.saved, [uid]: next } };
      });
    },
    [commit, report, savedIds, uid]
  );

  const signOut = useCallback(() => {
    if (isFirebaseConfigured) {
      cloud.logOut().catch(report);
      return;
    }
    commit((prev) => ({ ...prev, currentUser: null }));
  }, [commit, report]);

  const createEvent = useCallback(
    async (input: CreateEventInput): Promise<WorkshopEvent> => {
      assertAdmin();
      const id = `evt-${Date.now()}`;
      const baseSlug = slugify(input.title) || 'studio-workshop';
      const slug = `${baseSlug}-${String(Date.now()).slice(-4)}`;
      const hostId = state.currentUser?.id ?? 'host-maya';

      const newEvent: WorkshopEvent = {
        id,
        slug,
        seriesId: input.seriesId || `series-${baseSlug}`,
        hostId,
        hostName: input.hostName || state.currentUser?.name || 'Maya Lin',
        hostStudio: input.hostStudio || 'Hearthstone Clay Studio',
        hostAvatarUrl: '/images/host-maya.jpg',
        hostBio: 'Independent maker hosting small-group hands-on sessions.',
        hostVerified: true,

        title: input.title,
        shortDescription: input.shortDescription,
        description: input.description,
        category: input.category,
        categories: input.categories ?? [input.category],
        tags: input.tags,
        skillLevel: input.skillLevel,

        dateDisplay: input.dateDisplay,
        timeRangeDisplay: input.timeRangeDisplay,
        fullDateDisplay: input.fullDateDisplay,
        startAtIso: input.startAtIso,
        endAtIso: input.endAtIso,
        timezone: 'America/Los_Angeles',

        location: {
          venueName: input.venueName || input.hostStudio,
          address: input.address || '418 Alder St, Suite 2B',
          district: input.district || 'Arts District',
          city: input.city || 'Portland',
        },
        locationPhotos: input.locationPhotos?.length
          ? input.locationPhotos
          : input.locationPhotoUrl
          ? [
              {
                url: input.locationPhotoUrl,
                alt: `${input.hostStudio} studio space`,
                caption: input.locationPhotoCaption || 'Workshop studio interior',
              },
            ]
          : [],

        coverImage: input.coverImage,
        coverAlt: input.title,
        includedItems: input.includedItems,

        price: input.price,
        currency: 'USD',
        capacity: input.capacity,
        bookedCount: 0,
        costPerEvent: input.costPerEvent,
        costPerAttendee: input.costPerAttendee,

        status: input.status ?? 'published',
        isFeatured: false,
        showInPastShowcase: false,

        previousEditions: input.previousEditions ?? [],
        ratingAvg: 0,
        ratingCount: 0,
        createdAt: new Date().toISOString(),
      };

      if (isFirebaseConfigured) {
        const user = state.currentUser;
        if (!user) throw new Error('Sign in to publish a workshop.');
        const all = input.locationPhotos ?? [];
        const photos = all.filter((p) => p.url.startsWith('data:'));
        const record: WorkshopEvent = {
          ...newEvent,
          hostId: user.id,
          hostAvatarUrl: user.avatarUrl ?? '/images/no-photo.svg',
          hostVerified: false,
          coverImage: photos.length ? await makeThumbnail(photos[0].url) : newEvent.coverImage,
          locationPhotos: newEvent.locationPhotos.filter((p) => !p.url.startsWith('data:')),
          ...(photos.length ? { photoSetId: id } : {}),
        };
        await cloud.publishEvent(record, photos);
        return record;
      }

      commit((prev) => ({
        ...prev,
        events: [newEvent, ...prev.events],
      }));
      return newEvent;
    },
    [assertAdmin, commit, state.currentUser]
  );

  const updateEvent = useCallback(
    (id: string, patch: Partial<WorkshopEvent>) => {
      assertAdmin(id);
      if (isFirebaseConfigured) {
        cloud.patchEvent(id, patch).catch(report);
        return;
      }
      commit((prev) => ({
        ...prev,
        events: prev.events.map((ev) => (ev.id === id ? { ...ev, ...patch } : ev)),
      }));
    },
    [assertAdmin, commit, report]
  );

  const openBookingIds = useCallback(
    (eventId: string) =>
      state.bookings
        .filter((b) => b.eventId === eventId && b.status !== 'cancelled')
        .map((b) => b.id),
    [state.bookings]
  );

  // Demo mode keeps photos in the browser, which has limited room.
  const assertRoom = useCallback((value: unknown) => {
    try {
      window.localStorage.setItem('kc_space_check', JSON.stringify(value));
      window.localStorage.removeItem('kc_space_check');
    } catch {
      throw new Error('Not enough browser storage for these photos. Remove some and try again.');
    }
  }, []);

  const editEvent = useCallback(
    async (id: string, patch: Partial<WorkshopEvent>, photos: EventMedia[] | null) => {
      assertAdmin(id);
      const target = state.events.find((e) => e.id === id);
      if (!target) throw new Error('This workshop no longer exists.');
      const next: Partial<WorkshopEvent> = { ...patch };

      if (isFirebaseConfigured) {
        const uploads = photos?.filter((p) => p.url.startsWith('data:')) ?? null;
        if (photos && uploads) {
          const kept = photos.filter((p) => !p.url.startsWith('data:'));
          next.coverImage = uploads.length
            ? await makeThumbnail(uploads[0].url)
            : kept[0]?.url ?? NO_PHOTO;
          next.locationPhotos = kept;
          next.galleryImages = [];
          next.photoSetId = uploads.length ? id : '';
        }
        await cloud.updateEventDetails(target, next, uploads, openBookingIds(id));
        return;
      }

      if (photos) {
        assertRoom(photos);
        next.coverImage = photos[0]?.url ?? NO_PHOTO;
        next.locationPhotos = photos;
        next.galleryImages = [];
      }
      const capacity = next.capacity ?? target.capacity;
      if (next.status === 'published' || target.status !== 'expired') {
        next.status = target.bookedCount >= capacity ? 'sold_out' : 'published';
      }
      commit((prev) => ({
        ...prev,
        events: prev.events.map((ev) => (ev.id === id ? { ...ev, ...next } : ev)),
        bookings: prev.bookings.map((b) =>
          b.eventId === id && b.status !== 'cancelled'
            ? {
                ...b,
                eventTitle: next.title ?? b.eventTitle,
                eventDateDisplay: next.dateDisplay ?? b.eventDateDisplay,
              }
            : b
        ),
      }));
    },
    [assertAdmin, assertRoom, commit, openBookingIds, state.events]
  );

  const deleteEvent = useCallback(
    async (id: string) => {
      assertAdmin(id);
      const target = state.events.find((e) => e.id === id);
      if (!target) return;
      if (isFirebaseConfigured) {
        const keepRecapPhotos = state.events.some(
          (e) => e.id !== id && e.previousEditions.some((ed) => ed.recapSetId === id)
        );
        await cloud.removeEvent(target, openBookingIds(id), keepRecapPhotos);
        return;
      }
      commit((prev) => ({
        ...prev,
        events: prev.events.filter((ev) => ev.id !== id),
        bookings: prev.bookings.map((b) =>
          b.eventId === id ? { ...b, status: 'cancelled' } : b
        ),
      }));
    },
    [assertAdmin, commit, openBookingIds, state.events]
  );

  const addPostEventRecap = useCallback(
    async (eventId: string, summary: string, photos: EventMedia[]) => {
      assertAdmin(eventId);
      const target = state.events.find((e) => e.id === eventId);
      if (!target) throw new Error('This workshop no longer exists.');
      if (isFirebaseConfigured) {
        await cloud.saveRecap(target, summary, photos);
        return;
      }
      assertRoom(photos);
      commit((prev) => ({
        ...prev,
        events: prev.events.map((ev) =>
          ev.id === eventId
            ? {
                ...ev,
                showInPastShowcase: true,
                postEventRecap: {
                  summary,
                  photos: [...photos, ...(ev.postEventRecap?.photos ?? [])],
                  publishedAt: new Date().toISOString(),
                },
              }
            : ev
        ),
      }));
    },
    [assertAdmin, assertRoom, commit, state.events]
  );

  const bookEvent = useCallback(
    async (input: BookEventInput) => {
      const target = state.events.find((e) => e.id === input.eventId);
      if (!target) {
        return { ok: false as const, error: 'Workshop not found.' };
      }
      if (target.status === 'expired' || target.status === 'cancelled') {
        return { ok: false as const, error: 'This session has already ended.' };
      }
      const seatsLeft = target.capacity - target.bookedCount;
      if (input.seats < 1 || input.seats > seatsLeft) {
        return {
          ok: false as const,
          error: seatsLeft === 0 ? 'This session is sold out.' : `Only ${seatsLeft} seats left.`,
        };
      }

      const totalAmount = target.price * input.seats;
      const platformFee = Math.round(totalAmount * PLATFORM_FEE_RATE);
      let booking: Booking = {
        id: `bk-${Date.now()}-${generateTicketCode()}`,
        eventId: target.id,
        eventTitle: target.title,
        eventDateDisplay: target.dateDisplay,
        hostId: target.hostId,
        hostStudio: target.hostStudio,
        category: target.category,
        userId: state.currentUser?.id,
        attendeeName: input.attendeeName.trim(),
        attendeeEmail: input.attendeeEmail.trim(),
        seats: input.seats,
        unitPrice: target.price,
        totalAmount,
        platformFee,
        status: 'confirmed',
        ticketCode: generateTicketCode(),
        createdAt: new Date().toISOString(),
      };

      if (isFirebaseConfigured) {
        const user = state.currentUser;
        if (!user) return { ok: false as const, error: 'Sign in to reserve a seat.' };
        try {
          booking = await cloud.reserve(target.id, (latest) => ({
            ...booking,
            userId: user.id,
            hostId: latest.hostId,
            unitPrice: latest.price,
            totalAmount: latest.price * input.seats,
            platformFee: Math.round(latest.price * input.seats * PLATFORM_FEE_RATE),
          }));
          return { ok: true as const, booking };
        } catch (e) {
          console.error(e);
          return { ok: false as const, error: 'Could not reserve. Please try again.' };
        }
      }

      const nextBooked = target.bookedCount + input.seats;
      const nextStatus: EventStatus =
        nextBooked >= target.capacity ? 'sold_out' : target.status;

      commit((prev) => ({
        ...prev,
        bookings: [booking, ...prev.bookings],
        events: prev.events.map((ev) =>
          ev.id === target.id
            ? { ...ev, bookedCount: nextBooked, status: nextStatus }
            : ev
        ),
      }));

      return { ok: true as const, booking };
    },
    [commit, state.currentUser, state.events]
  );

  const cancelBooking = useCallback(
    (bookingId: string) => {
      const target = state.bookings.find((b) => b.id === bookingId);
      if (!target || target.status === 'cancelled') return;

      if (isFirebaseConfigured) {
        cloud.release(target).catch(report);
        return;
      }

      commit((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) =>
          b.id === bookingId ? { ...b, status: 'cancelled' } : b
        ),
        events: prev.events.map((ev) => {
          if (ev.id !== target.eventId) return ev;
          const nextBooked = Math.max(0, ev.bookedCount - target.seats);
          return {
            ...ev,
            bookedCount: nextBooked,
            status: ev.status === 'sold_out' ? 'published' : ev.status,
          };
        }),
      }));
    },
    [commit, report, state.bookings]
  );

  const addExpense = useCallback(
    (input: Omit<Expense, 'id' | 'createdAt'>) => {
      assertAdmin();
      const expense: Expense = {
        ...input,
        id: `exp-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      if (isFirebaseConfigured) {
        cloud.saveExpense(expense).catch(report);
        return;
      }
      commit((prev) => ({ ...prev, expenses: [expense, ...prev.expenses] }));
    },
    [assertAdmin, commit, report]
  );

  const deleteExpense = useCallback(
    (expenseId: string) => {
      assertAdmin();
      if (isFirebaseConfigured) {
        cloud.removeExpense(expenseId).catch(report);
        return;
      }
      commit((prev) => ({
        ...prev,
        expenses: prev.expenses.filter((e) => e.id !== expenseId),
      }));
    },
    [assertAdmin, commit, report]
  );

  const subscribeSeriesAlert = useCallback(
    (eventId: string, email: string) => {
      const trimmed = email.trim().toLowerCase();
      if (!trimmed || !trimmed.includes('@')) {
        return { ok: false, message: 'Please enter a valid email address.' };
      }
      const ev = state.events.find((e) => e.id === eventId);
      if (!ev) return { ok: false, message: 'Event not found.' };

      const exists = state.alerts.some(
        (a) => a.eventId === eventId && a.email.toLowerCase() === trimmed
      );
      if (exists) {
        return { ok: true, message: "You're already on the list for the next edition." };
      }

      const alert: SeriesAlert = {
        id: `al-${Date.now()}`,
        eventId,
        seriesId: ev.seriesId,
        eventTitle: ev.title,
        email: trimmed,
        createdAt: new Date().toISOString(),
      };
      if (isFirebaseConfigured) cloud.saveAlert(alert).catch(report);
      commit((prev) => ({ ...prev, alerts: [alert, ...prev.alerts] }));
      return { ok: true, message: "We'll email you as soon as the next edition opens." };
    },
    [commit, report, state.alerts, state.events]
  );

  return (
    <AppContext.Provider
      value={{
        hydrated,
        isLiveFirebase: isFirebaseConfigured,
        events: state.events,
        bookings: state.bookings,
        categories: state.categories,
        expenses: state.expenses,
        alerts: state.alerts,
        currentUser,
        isAdmin,
        signUpAdmin,
        signInAdmin,
        accessReady,
        savedIds,
        toggleSaved,
        syncError,
        dismissSyncError,
        signIn,
        signUp,
        signOut,
        createEvent,
        updateEvent,
        editEvent,
        deleteEvent,
        addPostEventRecap,
        bookEvent,
        cancelBooking,
        addExpense,
        deleteExpense,
        subscribeSeriesAlert,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppStore() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppStore must be used inside AppProvider');
  return ctx;
}
