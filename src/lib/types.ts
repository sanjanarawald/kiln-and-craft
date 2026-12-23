export type UserRole = 'attendee' | 'host';

export type EventStatus =
  | 'draft'
  | 'pending_review'
  | 'published'
  | 'sold_out'
  | 'expired'
  | 'cancelled';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  studioName?: string;
  bio?: string;
  createdAt: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description?: string;
  active: boolean;
  order: number;
}

export interface EventMedia {
  url: string;
  alt: string;
  caption?: string;
}

export interface PreviousEdition {
  id: string;
  editionLabel: string;
  dateLabel: string;
  attendeeCount: number;
  ratingAvg: number;
  notes: string;
  photos: EventMedia[];
  recapSetId?: string; // workshop whose uploaded recap photos belong to this run
}

export interface WorkshopEvent {
  id: string;
  slug: string;
  seriesId?: string;
  hostId: string;
  hostName: string;
  hostStudio: string;
  hostAvatarUrl: string;
  hostBio: string;
  hostVerified: boolean;

  title: string;
  shortDescription: string;
  description: string;
  category: string; // primary category name e.g. 'Pottery'
  categories?: string[]; // every category the host picked
  tags: string[]; // secondary criteria labels e.g. ['Clay', 'Wheel Throwing', 'Beginner']
  skillLevel: 'Beginner' | 'Intermediate' | 'All Levels';

  dateDisplay: string; // e.g. 'SAT, OCT 24 · 2:00 PM'
  timeRangeDisplay: string; // e.g. '2:00 PM – 4:30 PM'
  fullDateDisplay: string; // e.g. 'Saturday, Oct 24 · 2:00 PM – 4:30 PM'
  startAtIso: string;
  endAtIso: string;
  timezone: string;

  location: {
    venueName: string;
    address: string;
    district: string;
    city: string;
    directionsNote?: string;
  };
  locationPhotos: EventMedia[];

  coverImage: string;
  coverAlt: string;
  galleryImages?: EventMedia[]; // extra uploaded photos beyond the cover
  photoSetId?: string; // uploaded photos stored as separate Firestore records
  lastBookingId?: string; // lets the security rules check seat changes
  includedItems: string[];

  price: number; // USD whole dollars for clean display
  currency: string;
  capacity: number;
  bookedCount: number;
  costPerEvent: number; // Host-entered base expense (studio, firing, tools)
  costPerAttendee: number; // Variable materials cost per seat

  status: EventStatus;
  isFeatured: boolean;
  showInPastShowcase: boolean;

  previousEditions: PreviousEdition[];
  postEventRecap?: {
    summary: string;
    photos: EventMedia[];
    photoCount?: number; // uploaded photos stored as separate Firestore records
    publishedAt: string;
  };

  ratingAvg: number;
  ratingCount: number;
  createdAt: string;
}

export interface Booking {
  id: string;
  eventId: string;
  eventTitle: string;
  eventDateDisplay: string;
  hostId: string;
  hostStudio: string;
  category: string;
  userId?: string;
  attendeeName: string;
  attendeeEmail: string;
  seats: number;
  unitPrice: number;
  totalAmount: number;
  platformFee: number;
  status: 'confirmed' | 'cancelled' | 'checked_in';
  ticketCode: string;
  createdAt: string;
}

export interface Expense {
  id: string;
  hostId: string;
  eventId: string;
  eventTitle: string;
  label: string;
  category: 'Materials' | 'Kiln Firing' | 'Venue' | 'Tools' | 'Other';
  amount: number;
  createdAt: string;
}

export interface SeriesAlert {
  id: string;
  eventId: string;
  seriesId?: string;
  eventTitle: string;
  email: string;
  createdAt: string;
}

export interface HostProfileSummary {
  id: string;
  name: string;
  studioName: string;
  email: string;
  avatarUrl: string;
  verified: boolean;
  commissionRate: number; // e.g. 0.08 = 8%
  eventsCount: number;
  totalBookings: number;
  joinedAt: string;
}

export interface SearchFilterState {
  query: string;
  category: string;
  skillLevel: string;
  maxPrice: number | null;
  city: string;
  includePast: boolean;
  sortBy: 'soonest' | 'price_asc' | 'price_desc' | 'popular';
}
