# Kiln & Craft

Workshop booking and hosting for pottery, clay, painting, printmaking, textiles and woodcraft.
Built with Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS and Firebase (Auth and Firestore).

## Pages

| Route | What it does |
|---|---|
| `/` | Home: browse by craft, upcoming sessions, how booking works, FAQ |
| `/discover` | Search and filter workshops |
| `/calendar` | Workshops by month and day |
| `/events/[slug]` | Workshop details, photos, saving and booking |
| `/saved` | Your saved workshops |
| `/bookings` | Your reservations |
| `/auth` | Sign up and sign in |
| `/admin` | An Admin's own analytics, workshops, attendees (CSV export), returning customers, expenses |
| `/admin/create` | Admins: publish a workshop, edit it (`?edit=id`) or run the next edition (`?next=id`) |

## Getting started

Requires Node.js 20 or newer.

```powershell
npm ci
```

```powershell
npm run dev
```

Then open http://localhost:3000.

## Configuration

Without Firebase settings the app runs in **demo mode**: sample data, kept in the visitor's browser.

For live data, copy `.env.local.example` to `.env.local` and fill in your Firebase Web App values.
Never commit `.env.local`.

In the Firebase console, enable Email/Password sign-in and Firestore. Publish the rules and indexes:

```powershell
npx firebase-tools deploy --only firestore --project YOUR_PROJECT_ID
```

Firebase Storage is not used. Photos are resized in the browser and saved in Firestore.
`storage.rules` is kept for reference and is not deployed.

## Admins

An **Admin** is someone who runs workshops. Visiting `/admin` shows **Sign up as an Admin**, with
**Sign in instead** below it; both take only an email and password. Signing up with an email that
is already an Admin is refused; a customer account can sign up once with its own password. An Admin who is
already signed in goes straight to the panel. Each Admin sees and changes only their own workshops, bookings and
expenses, which `firestore.rules` enforces. Publish the rules (see above) before this works.
Nothing on the public site links to `/admin`.

This is stored as `admins/{uid}`. To remove someone's Admin access, delete that document in the
Firebase console. In demo mode, signing up with `admin@kilnandcraft.demo` and any password opens the sample studio.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript |
| `npm test` | Unit tests |
| `npm run check` | All of the above checks and a build |

## Deploying

1. Set the `NEXT_PUBLIC_FIREBASE_*` variables in your host **before** building; they are baked into the build.
2. Build with `npm run build` and serve with `npm start`, or connect the repository to a Next.js host such as Vercel.
3. In Firebase, add your domain under Authentication → Settings → Authorized domains.
4. Publish `firestore.rules` as above.

## Project layout

```
public/images/            Artwork and sample photos
src/app/                  Routes
src/components/layout/    Navbar and footer
src/components/workshops/ Workshop card, save button and past-sessions section
src/components/home/      Homepage sections
src/components/admin/     Admin sign-in gate
src/lib/                  State, Firebase access, search, formatting, types, sample data
tests/                    Unit tests
```

## Before going public

- Payments are not connected. Bookings are recorded, but no money is collected.
- No emails are sent, including for cancellations and "notify me" sign-ups.
- Anyone can add a "notify me" record without signing in. Consider Firebase App Check against spam.
