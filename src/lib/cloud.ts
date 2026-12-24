// Everything that talks to Firebase. The store only calls these when keys are configured.
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Query,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import type {
  Booking,
  EventMedia,
  Expense,
  SeriesAlert,
  UserProfile,
  WorkshopEvent,
} from './types';

function services() {
  if (!auth || !db) throw new Error('Firebase is not configured.');
  return { auth, db };
}

/* ---------- Accounts ---------- */

export const currentUid = () => auth?.currentUser?.uid;

export function watchUser(
  onUser: (user: UserProfile | null) => void,
  onError: (e: Error) => void
) {
  const { auth, db } = services();
  let stopProfile = () => {};
  const stopAuth = onAuthStateChanged(auth, (account) => {
    stopProfile();
    stopProfile = () => {};
    if (!account) return onUser(null);
    stopProfile = onSnapshot(
      doc(db, 'users', account.uid),
      (snap) => {
        const fallback: UserProfile = {
          id: account.uid,
          name: account.displayName || account.email?.split('@')[0] || 'Maker',
          email: account.email || '',
          role: 'attendee',
          createdAt: new Date().toISOString(),
        };
        onUser(snap.exists() ? (snap.data() as UserProfile) : fallback);
      },
      (e) => {
        // Signing out cuts off this read, which is not a fault worth reporting.
        if (currentUid() === account.uid) onError(e);
      }
    );
  });
  return () => {
    stopProfile();
    stopAuth();
  };
}

export async function register(name: string, email: string, password: string) {
  const { auth, db } = services();
  const { user } = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(user, { displayName: name });
  const profile: UserProfile = {
    id: user.uid,
    name,
    email,
    role: 'attendee',
    createdAt: new Date().toISOString(),
  };
  await setDoc(doc(db, 'users', user.uid), profile);
}

export async function logIn(email: string, password: string) {
  await signInWithEmailAndPassword(services().auth, email, password);
}

export const logOut = () => signOut(services().auth);

// An account is an Admin once it has a record here.
export function watchAdmin(uid: string, onData: (isAdmin: boolean) => void) {
  return onSnapshot(
    doc(services().db, 'admins', uid),
    (snap) => onData(snap.exists()),
    (e) => {
      console.error(e);
      onData(false);
    }
  );
}

// Records an account as an Admin: a new one, or a customer's own with its password.
// An email that is already an Admin is refused.
export async function signUpAdmin(email: string, password: string) {
  const { auth, db } = services();
  const before = auth.currentUser?.uid;
  try {
    await register(email.split('@')[0], email, password);
  } catch (e) {
    if ((e as { code?: string }).code !== 'auth/email-already-in-use') throw e;
    try {
      await logIn(email, password);
    } catch {
      throw Object.assign(new Error('Email in use'), { code: 'kc/email-in-use' });
    }
  }
  const ref = doc(db, 'admins', auth.currentUser!.uid);
  if ((await getDoc(ref)).exists()) {
    // A refused sign-up should not leave someone newly signed in.
    if (auth.currentUser!.uid !== before) await logOut();
    throw Object.assign(new Error('Already an Admin'), { code: 'kc/admin-exists' });
  }
  await setDoc(ref, { createdAt: new Date().toISOString() });
}

// Signs in, and refuses an account that has not signed up as an Admin.
export async function signInAdmin(email: string, password: string) {
  const { auth, db } = services();
  await logIn(email, password);
  const uid = auth.currentUser!.uid;
  if (!(await getDoc(doc(db, 'admins', uid))).exists()) {
    throw Object.assign(new Error('Not an Admin'), { code: 'kc/not-admin' });
  }
}

/* ---------- Saved workshops ---------- */

export function watchSaved(
  uid: string,
  onData: (eventIds: string[]) => void,
  onError: (e: Error) => void
) {
  return onSnapshot(
    doc(services().db, 'saved', uid),
    (snap) => onData((snap.data()?.eventIds as string[] | undefined) ?? []),
    onError
  );
}

export const setSaved = (uid: string, eventId: string, saved: boolean) =>
  setDoc(
    doc(services().db, 'saved', uid),
    { eventIds: saved ? arrayUnion(eventId) : arrayRemove(eventId) },
    { merge: true }
  );

/* ---------- Live lists ---------- */

// Combines several queries into one list without duplicates.
function watchMerged<T extends { id: string }>(
  queries: Query[],
  onData: (items: T[]) => void,
  onError: (e: Error) => void
) {
  const results: (T[] | undefined)[] = queries.map(() => undefined);
  const stops = queries.map((q, i) =>
    onSnapshot(
      q,
      (snap) => {
        results[i] = snap.docs.map((d) => d.data() as T);
        if (results.some((r) => !r)) return;
        const byId = new Map(results.flatMap((r) => r!).map((item) => [item.id, item]));
        onData(Array.from(byId.values()));
      },
      onError
    )
  );
  return () => stops.forEach((stop) => stop());
}

// Everyone gets the public workshops, plus any of their own.
export function watchEvents(
  uid: string | undefined,
  onData: (events: WorkshopEvent[]) => void,
  onError: (e: Error) => void
) {
  const events = collection(services().db, 'events');
  const queries: Query[] = [
    query(events, where('status', 'in', ['published', 'sold_out', 'expired'])),
  ];
  if (uid) queries.push(query(events, where('hostId', '==', uid)));
  return watchMerged<WorkshopEvent>(queries, onData, onError);
}

// Bookings the person made, and bookings on their own workshops.
export function watchBookings(
  uid: string,
  onData: (bookings: Booking[]) => void,
  onError: (e: Error) => void
) {
  const bookings = collection(services().db, 'bookings');
  return watchMerged<Booking>(
    [query(bookings, where('userId', '==', uid)), query(bookings, where('hostId', '==', uid))],
    (items) => onData(items.sort((a, b) => b.createdAt.localeCompare(a.createdAt))),
    onError
  );
}

export function watchExpenses(
  uid: string,
  onData: (expenses: Expense[]) => void,
  onError: (e: Error) => void
) {
  const expenses = collection(services().db, 'expenses');
  return watchMerged<Expense>([query(expenses, where('hostId', '==', uid))], onData, onError);
}

/* ---------- Workshops and photos ---------- */

// Each photo is its own record, because one Firestore record is limited to about 1 MB.
export async function publishEvent(event: WorkshopEvent, photos: EventMedia[]) {
  const { db } = services();
  const batch = writeBatch(db);
  batch.set(doc(db, 'events', event.id), event);
  photos.forEach((photo, index) => {
    batch.set(doc(db, 'eventPhotos', `${event.id}_${index}`), {
      ...photo,
      eventId: event.id,
      hostId: event.hostId,
      index,
    });
  });
  await batch.commit();
}

export async function fetchPhotos(photoSetId: string): Promise<EventMedia[]> {
  const { db } = services();
  const snap = await getDocs(
    query(collection(db, 'eventPhotos'), where('eventId', '==', photoSetId))
  );
  return snap.docs
    .map((d) => d.data() as EventMedia & { index: number })
    .sort((a, b) => a.index - b.index)
    .map(({ url, alt }) => ({ url, alt }));
}

// Saves an Admin's edits without touching the seats people have already booked.
export async function updateEventDetails(
  event: WorkshopEvent,
  patch: Partial<WorkshopEvent>,
  photos: EventMedia[] | null, // null leaves the uploaded photos as they are
  bookingIds: string[]
) {
  const { db } = services();
  const oldPhotos = photos && event.photoSetId ? (await fetchPhotos(event.photoSetId)).length : 0;
  await runTransaction(db, async (tx) => {
    const eventRef = doc(db, 'events', event.id);
    const latest = (await tx.get(eventRef)).data() as WorkshopEvent | undefined;
    if (!latest) throw new Error('This workshop no longer exists.');
    const capacity = patch.capacity ?? latest.capacity;
    if (capacity < latest.bookedCount) {
      throw new Error(`${latest.bookedCount} seats are already booked.`);
    }
    const status =
      patch.status === 'published' || latest.status !== 'expired'
        ? latest.bookedCount >= capacity
          ? 'sold_out'
          : 'published'
        : 'expired';
    tx.update(eventRef, { ...patch, status });
    photos?.forEach((photo, index) => {
      tx.set(doc(db, 'eventPhotos', `${event.id}_${index}`), {
        ...photo,
        eventId: event.id,
        hostId: event.hostId,
        index,
      });
    });
    if (photos) {
      for (let index = photos.length; index < oldPhotos; index++) {
        tx.delete(doc(db, 'eventPhotos', `${event.id}_${index}`));
      }
    }
    bookingIds.forEach((id) =>
      tx.update(doc(db, 'bookings', id), {
        eventTitle: patch.title ?? latest.title,
        eventDateDisplay: patch.dateDisplay ?? latest.dateDisplay,
      })
    );
  });
}

// Cancels the open bookings and removes the workshop with its photos.
export async function removeEvent(
  event: WorkshopEvent,
  bookingIds: string[],
  keepRecapPhotos: boolean
) {
  const { db } = services();
  const owned = (name: string) =>
    getDocs(query(collection(db, name), where('eventId', '==', event.id)));
  const photos = (await owned('eventPhotos')).docs;
  const recaps = keepRecapPhotos ? [] : (await owned('recapPhotos')).docs;
  const batch = writeBatch(db);
  bookingIds.forEach((id) => batch.update(doc(db, 'bookings', id), { status: 'cancelled' }));
  [...photos, ...recaps].forEach((d) => batch.delete(d.ref));
  batch.delete(doc(db, 'events', event.id));
  await batch.commit();
}

export async function saveRecap(event: WorkshopEvent, summary: string, photos: EventMedia[]) {
  const { db } = services();
  const batch = writeBatch(db);
  const stamp = Date.now();
  photos.forEach((photo, i) => {
    batch.set(doc(db, 'recapPhotos', `${event.id}_${stamp}_${i}`), {
      ...photo,
      eventId: event.id,
      hostId: event.hostId,
      order: stamp * 100 + i,
    });
  });
  batch.update(doc(db, 'events', event.id), {
    showInPastShowcase: true,
    postEventRecap: {
      summary,
      photos: event.postEventRecap?.photos ?? [],
      photoCount: (event.postEventRecap?.photoCount ?? 0) + photos.length,
      publishedAt: new Date().toISOString(),
    },
  });
  await batch.commit();
}

export async function fetchRecapPhotos(eventId: string): Promise<EventMedia[]> {
  const { db } = services();
  const snap = await getDocs(query(collection(db, 'recapPhotos'), where('eventId', '==', eventId)));
  return snap.docs
    .map((d) => d.data() as EventMedia & { order: number })
    .sort((a, b) => b.order - a.order)
    .map(({ url, alt, caption }) => ({ url, alt, caption }));
}

export const patchEvent = (id: string, patch: Partial<WorkshopEvent>) =>
  updateDoc(doc(services().db, 'events', id), patch);

/* ---------- Bookings ---------- */

// A transaction, so two people cannot take the last seat.
export async function reserve(
  eventId: string,
  build: (event: WorkshopEvent) => Booking
): Promise<Booking> {
  const { db } = services();
  return runTransaction(db, async (tx) => {
    const eventRef = doc(db, 'events', eventId);
    const event = (await tx.get(eventRef)).data() as WorkshopEvent | undefined;
    if (!event) throw new Error('Workshop not found.');
    const booking = build(event);
    const bookedCount = event.bookedCount + booking.seats;
    if (bookedCount > event.capacity) {
      throw new Error(`Only ${event.capacity - event.bookedCount} seats left.`);
    }
    tx.set(doc(db, 'bookings', booking.id), booking);
    tx.update(eventRef, {
      bookedCount,
      status: bookedCount >= event.capacity ? 'sold_out' : 'published',
      lastBookingId: booking.id,
    });
    return booking;
  });
}

export async function release(booking: Booking) {
  const { db } = services();
  await runTransaction(db, async (tx) => {
    const eventRef = doc(db, 'events', booking.eventId);
    const event = (await tx.get(eventRef)).data() as WorkshopEvent | undefined;
    tx.update(doc(db, 'bookings', booking.id), { status: 'cancelled' });
    if (!event) return;
    tx.update(eventRef, {
      bookedCount: Math.max(0, event.bookedCount - booking.seats),
      status: event.status === 'sold_out' ? 'published' : event.status,
      lastBookingId: booking.id,
    });
  });
}

/* ---------- Expenses and alerts ---------- */

export const saveExpense = (expense: Expense) =>
  setDoc(doc(services().db, 'expenses', expense.id), expense);

export const removeExpense = (id: string) => deleteDoc(doc(services().db, 'expenses', id));

export const saveAlert = (alert: SeriesAlert) =>
  setDoc(doc(services().db, 'seriesAlerts', alert.id), alert);
