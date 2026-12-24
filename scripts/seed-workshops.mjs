// Publishes dummy workshops to your Firebase project, for testing the assistant.
// You are asked for the email and password of the Admin account that will own them.
//   node --env-file=.env.local scripts/seed-workshops.mjs            create or refresh
//   node --env-file=.env.local scripts/seed-workshops.mjs --remove   delete them again
//   node scripts/seed-workshops.mjs --dry-run                        only list them
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';

// title, category, level, city, days from today, start hour, price, seats, booked, keyword
const WORKSHOPS = [
  ['Wheel Throwing for Beginners', 'Pottery', 'Beginner', 'Portland', 3, 10, 65, 10, 4, 'wheel'],
  ['Evening Mug Making', 'Pottery', 'All Levels', 'Seattle', 5, 18, 55, 8, 7, 'mugs'],
  ['Advanced Teapot Throwing', 'Pottery', 'Intermediate', 'Denver', 12, 13, 120, 6, 2, 'teapot'],
  ['Hand-Built Clay Planters', 'Clay', 'Beginner', 'Austin', 4, 11, 45, 12, 3, 'planters'],
  ['Clay Play for Adults', 'Clay', 'All Levels', 'Portland', 9, 17, 35, 14, 14, 'pinch pots'],
  ['Sculpting Small Figures', 'Clay', 'Intermediate', 'Seattle', 20, 14, 80, 8, 1, 'sculpture'],
  ['Watercolour Botanicals', 'Painting', 'Beginner', 'Denver', 2, 10, 40, 15, 6, 'watercolour'],
  ['Weekend Oil Painting', 'Painting', 'Intermediate', 'Austin', 16, 13, 95, 10, 5, 'oils'],
  ['Sunset Acrylic Night', 'Painting', 'All Levels', 'Portland', 7, 19, 30, 20, 11, 'acrylic'],
  ['Linocut Postcards', 'Printmaking', 'Beginner', 'Seattle', 6, 11, 50, 10, 9, 'linocut'],
  ['Screen Print Your Tote', 'Printmaking', 'All Levels', 'Austin', 14, 15, 60, 12, 0, 'screen printing'],
  ['Indigo Dyeing Afternoon', 'Textiles', 'Beginner', 'Portland', 10, 14, 75, 10, 8, 'indigo'],
  ['Tapestry Weaving Basics', 'Textiles', 'Beginner', 'Denver', 25, 10, 85, 8, 3, 'weaving'],
  ['Visible Mending Circle', 'Textiles', 'All Levels', 'Seattle', 30, 18, 20, 16, 4, 'mending'],
  ['Carve a Walnut Spoon', 'Woodcraft', 'Beginner', 'Austin', 8, 9, 70, 8, 6, 'spoon'],
  ['Joinery: Build a Stool', 'Woodcraft', 'Intermediate', 'Portland', 35, 10, 150, 6, 5, 'stool'],
  ['Wooden Serving Boards', 'Woodcraft', 'All Levels', 'Denver', 18, 13, 90, 10, 2, 'serving board'],
  ['Last Month: Raku Firing', 'Pottery', 'Intermediate', 'Portland', -20, 12, 110, 8, 8, 'raku'],
];

const STUDIOS = {
  Portland: ['Hearthstone Test Studio', '12 Sample St', 'Arts District'],
  Seattle: ['Harbor Test Studio', '34 Sample Ave', 'Ballard'],
  Denver: ['Foothill Test Studio', '56 Sample Rd', 'RiNo'],
  Austin: ['Live Oak Test Studio', '78 Sample Blvd', 'East Side'],
};

const IMAGES = {
  Pottery: '/images/wheel-throwing.jpg',
  Clay: '/images/studio-hearthstone.svg',
  Painting: '/images/botanical-watercolor.jpg',
  Printmaking: '/images/linocut-printmaking.jpg',
  Textiles: '/images/tapestry-weaving.jpg',
  Woodcraft: '/images/walnut-spoon.svg',
};

const clock = (hour) => `${hour % 12 || 12}:00 ${hour < 12 ? 'AM' : 'PM'}`;

function build(hostId, today = new Date()) {
  return WORKSHOPS.map((row, i) => {
    const [title, category, skillLevel, city, days, hour, price, capacity, bookedCount, keyword] = row;
    // The app stores the local date and time as if it were UTC.
    const start = new Date(
      Date.UTC(today.getFullYear(), today.getMonth(), today.getDate() + days, hour)
    );
    const end = new Date(start.getTime() + 2.5 * 60 * 60 * 1000);
    const format = (options) => start.toLocaleDateString('en-US', { timeZone: 'UTC', ...options });
    const month = format({ month: 'short' });
    const range = `${clock(hour)} – ${clock(hour + 2).replace(':00', ':30')}`;
    const [studio, address, district] = STUDIOS[city];
    const id = `dummy-${hostId.slice(0, 6)}-${i + 1}`;
    const summary = `A test ${category.toLowerCase()} workshop: ${keyword}, ${skillLevel.toLowerCase()}.`;
    return {
      id,
      slug: `${title.toLowerCase().replace(/[^a-z]+/g, '-')}-${id}`,
      hostId,
      hostName: 'Test Host',
      hostStudio: studio,
      hostAvatarUrl: '/images/no-photo.svg',
      hostBio: 'A dummy host for testing.',
      hostVerified: false,
      title,
      shortDescription: summary,
      description: `${summary} This listing is dummy data and cannot be attended.`,
      category,
      categories: [category],
      tags: [keyword, skillLevel],
      skillLevel,
      dateDisplay: `${format({ weekday: 'short' })}, ${month} ${start.getUTCDate()} · ${clock(hour)}`.toUpperCase(),
      timeRangeDisplay: range,
      fullDateDisplay: `${format({ weekday: 'long' })}, ${month} ${start.getUTCDate()} · ${range}`,
      startAtIso: start.toISOString(),
      endAtIso: end.toISOString(),
      timezone: 'America/Los_Angeles',
      location: { venueName: studio, address, district, city },
      locationPhotos: [],
      coverImage: IMAGES[category],
      coverAlt: title,
      includedItems: ['All materials'],
      price,
      currency: 'USD',
      capacity,
      bookedCount,
      costPerEvent: 0,
      costPerAttendee: 0,
      status: days < 0 ? 'expired' : bookedCount >= capacity ? 'sold_out' : 'published',
      isFeatured: false,
      showInPastShowcase: false,
      previousEditions: [],
      ratingAvg: 0,
      ratingCount: 0,
      createdAt: new Date().toISOString(),
    };
  });
}

function ask(question, hidden = false) {
  let muted = false;
  const output = new Writable({
    write(chunk, encoding, done) {
      if (!muted) process.stdout.write(chunk, encoding);
      done();
    },
  });
  const reader = createInterface({ input: process.stdin, output, terminal: true });
  return new Promise((resolve) => {
    reader.question(question, (answer) => {
      reader.close();
      if (hidden) process.stdout.write('\n');
      resolve(answer.trim());
    });
    muted = hidden;
  });
}

if (process.argv.includes('--dry-run')) {
  for (const e of build('dryrun')) {
    console.log(
      `${e.startAtIso.slice(0, 10)}  $${e.price}  ${e.status.padEnd(9)} ${e.capacity - e.bookedCount} left  ${e.location.city.padEnd(8)} ${e.title}`
    );
  }
  process.exit(0);
}

const { initializeApp } = await import('firebase/app');
const { createUserWithEmailAndPassword, getAuth, signInWithEmailAndPassword } = await import(
  'firebase/auth'
);
const { collection, deleteDoc, doc, getDoc, getDocs, getFirestore, query, setDoc, updateDoc, where } =
  await import('firebase/firestore');

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};
if (!config.apiKey || !config.projectId) {
  console.error('Firebase settings are missing. Run with --env-file=.env.local.');
  process.exit(1);
}

const app = initializeApp(config);
const auth = getAuth(app);
const db = getFirestore(app);

console.log(`Firebase project: ${config.projectId}`);
const email = await ask('Admin email (for example dummy@example.com): ');
const password = await ask('Password (at least 6 characters, not shown): ', true);

try {
  let user;
  try {
    ({ user } = await createUserWithEmailAndPassword(auth, email, password));
    await setDoc(doc(db, 'users', user.uid), {
      id: user.uid,
      name: 'Test Host',
      email,
      role: 'attendee',
      createdAt: new Date().toISOString(),
    });
    console.log('Created the account.');
  } catch (e) {
    if (e.code !== 'auth/email-already-in-use') throw e;
    ({ user } = await signInWithEmailAndPassword(auth, email, password));
  }

  const admin = doc(db, 'admins', user.uid);
  if (!(await getDoc(admin)).exists()) await setDoc(admin, { createdAt: new Date().toISOString() });

  if (process.argv.includes('--remove')) {
    const own = await getDocs(query(collection(db, 'events'), where('hostId', '==', user.uid)));
    const dummies = own.docs.filter((d) => d.id.startsWith('dummy-'));
    await Promise.all(dummies.map((d) => deleteDoc(d.ref)));
    console.log(`Removed ${dummies.length} dummy workshops.`);
  } else {
    const events = build(user.uid);
    for (const event of events) {
      const ref = doc(db, 'events', event.id);
      // The database only accepts a new workshop with no seats taken.
      await setDoc(ref, { ...event, bookedCount: 0 });
      await updateDoc(ref, { bookedCount: event.bookedCount });
    }
    console.log(`Published ${events.length} dummy workshops.`);
  }
  process.exit(0);
} catch (e) {
  console.error(`Failed: ${e.code ?? e.message}`);
  process.exit(1);
}
