import type {
  Booking,
  Category,
  Expense,
  HostProfileSummary,
  WorkshopEvent,
} from './types';

export const SEED_CATEGORIES: Category[] = [
  {
    id: 'cat-pottery',
    slug: 'pottery',
    name: 'Pottery',
    description: 'Wheel throwing, glazing, and functional stoneware classes.',
    active: true,
    order: 1,
  },
  {
    id: 'cat-clay',
    slug: 'clay',
    name: 'Clay',
    description: 'Hand-building, pinch pots, coil vessels, and sculpture.',
    active: true,
    order: 2,
  },
  {
    id: 'cat-painting',
    slug: 'painting',
    name: 'Painting',
    description: 'Botanical watercolor, gouache, and natural pigment studies.',
    active: true,
    order: 3,
  },
  {
    id: 'cat-printmaking',
    slug: 'printmaking',
    name: 'Printmaking',
    description: 'Linocut relief carving, monotypes, and letterpress editions.',
    active: true,
    order: 4,
  },
  {
    id: 'cat-textiles',
    slug: 'textiles',
    name: 'Textiles',
    description: 'Tapestry weaving, embroidery, and botanical natural dyeing.',
    active: true,
    order: 5,
  },
  {
    id: 'cat-woodcraft',
    slug: 'woodcraft',
    name: 'Woodcraft',
    description: 'Greenwood spoon carving, joinery, and hand-turned objects.',
    active: true,
    order: 6,
  },
];

export const SEED_HOSTS: HostProfileSummary[] = [
  {
    id: 'host-maya',
    name: 'Maya Lin',
    studioName: 'Hearthstone Clay Studio',
    email: 'maya@hearthstoneclay.com',
    avatarUrl: '/images/host-maya.jpg',
    verified: true,
    commissionRate: 0.08,
    eventsCount: 4,
    totalBookings: 46,
    joinedAt: '2025-03-14T10:00:00.000Z',
  },
  {
    id: 'host-clara',
    name: 'Clara Reyes',
    studioName: 'Garden Press Atelier',
    email: 'clara@gardenpress.co',
    avatarUrl: '/images/botanical-watercolor.jpg',
    verified: true,
    commissionRate: 0.08,
    eventsCount: 2,
    totalBookings: 24,
    joinedAt: '2025-05-02T10:00:00.000Z',
  },
  {
    id: 'host-copper',
    name: 'Daniel Okafor',
    studioName: 'Copperplate Collective',
    email: 'daniel@copperplate.co',
    avatarUrl: '/images/linocut-printmaking.jpg',
    verified: true,
    commissionRate: 0.08,
    eventsCount: 2,
    totalBookings: 21,
    joinedAt: '2025-06-18T10:00:00.000Z',
  },
  {
    id: 'host-loom',
    name: 'Nora Halvorsen',
    studioName: 'Loom & Linen Studio',
    email: 'nora@loomandlinen.co',
    avatarUrl: '/images/tapestry-weaving.jpg',
    verified: true,
    commissionRate: 0.08,
    eventsCount: 2,
    totalBookings: 17,
    joinedAt: '2025-07-11T10:00:00.000Z',
  },
];

export const SEED_EVENTS: WorkshopEvent[] = [
  {
    id: 'evt-wheel-throwing',
    slug: 'wheel-throwing-basics',
    seriesId: 'series-wheel-throwing',
    hostId: 'host-maya',
    hostName: 'Maya Lin',
    hostStudio: 'Hearthstone Clay Studio',
    hostAvatarUrl: '/images/host-maya.jpg',
    hostBio:
      'Production potter for nine years specializing in wood-fired and slate-glazed tableware.',
    hostVerified: true,

    title: 'Wheel Throwing Basics',
    shortDescription:
      'Shape your first stoneware mug with Maya Lin at Hearthstone Clay Studio. Clay and kiln firing included.',
    description:
      'Shape your first stoneware mug from raw speckled clay in a relaxed two-and-a-half-hour studio session. Ideal for first-time makers—no prior wheel experience needed. We cover centering, pulling even walls, trimming a clean foot ring, and choosing your food-safe glaze finish.',
    category: 'Pottery',
    tags: ['Clay', 'Wheel Throwing', 'Beginner'],
    skillLevel: 'Beginner',

    dateDisplay: 'SAT, OCT 24 · 2:00 PM',
    timeRangeDisplay: '2:00 PM – 4:30 PM',
    fullDateDisplay: 'Saturday, Oct 24 · 2:00 PM – 4:30 PM',
    startAtIso: '2027-10-24T14:00:00.000Z',
    endAtIso: '2027-10-24T16:30:00.000Z',
    timezone: 'America/Los_Angeles',

    location: {
      venueName: 'Hearthstone Clay Studio',
      address: '418 Alder St, Suite 2B',
      district: 'Arts District',
      city: 'Portland',
      directionsNote:
        'Enter through the courtyard gate behind the bakery. Bike racks and street parking available along Alder St.',
    },
    locationPhotos: [
      {
        url: '/images/studio-hearthstone.svg',
        alt: 'Sunlit pottery wheel bay at Hearthstone Clay Studio',
        caption: 'Main throwing bay with 10 shared studio wheels and natural north light',
      },
      {
        url: '/images/wheel-throwing.jpg',
        alt: 'Finished stoneware mugs glazed in slate blue',
        caption: 'Example slate-blue and raw terracotta finishes from our studio glaze wall',
      },
    ],

    coverImage: '/images/wheel-throwing.jpg',
    coverAlt: 'Two handmade speckled stoneware mugs with slate-blue glaze and terracotta bases',
    includedItems: [
      '2 lbs of speckled stoneware clay and shared studio wheel access',
      'Trimming, handle pulling, and food-safe slate or clear glaze finish',
      'Bisque and glaze kiln firing, ready for pickup in two weeks',
    ],

    price: 68,
    currency: 'USD',
    capacity: 10,
    bookedCount: 6,
    costPerEvent: 95,
    costPerAttendee: 11,

    status: 'published',
    isFeatured: true,
    showInPastShowcase: false,

    previousEditions: [
      {
        id: 'ed-wt-sep',
        editionLabel: 'September Edition',
        dateLabel: 'Sep 19',
        attendeeCount: 10,
        ratingAvg: 4.9,
        notes:
          'Sold-out Saturday afternoon group! Every maker finished at least two cylinders and a footed mug.',
        photos: [
          {
            url: '/images/wheel-throwing.jpg',
            alt: 'Mugs fired from September Wheel Throwing Basics',
            caption: 'Slate-dipped mugs freshly unloaded from the kiln',
          },
          {
            url: '/images/past-pottery-recap.svg',
            alt: 'Finished stoneware pieces from prior cohort',
            caption: 'Table display from our August & September kiln unload',
          },
        ],
      },
      {
        id: 'ed-wt-aug',
        editionLabel: 'August Edition',
        dateLabel: 'Aug 22',
        attendeeCount: 8,
        ratingAvg: 5.0,
        notes:
          'Warm late-summer workshop with herbal iced tea and extra speckle clay for handle practice.',
        photos: [
          {
            url: '/images/past-pottery-recap.svg',
            alt: 'August cohort ceramic cups and bowls',
            caption: 'Finished cups glazed in sage mist and oatmeal matte',
          },
        ],
      },
    ],

    ratingAvg: 4.9,
    ratingCount: 38,
    createdAt: '2026-10-01T10:00:00.000Z',
  },
  {
    id: 'evt-botanical-watercolor',
    slug: 'botanical-watercolor',
    seriesId: 'series-botanical-watercolor',
    hostId: 'host-clara',
    hostName: 'Clara Reyes',
    hostStudio: 'Garden Press Atelier',
    hostAvatarUrl: '/images/botanical-watercolor.jpg',
    hostBio:
      'Botanical illustrator and educator working with mineral pigments and archival cotton papers.',
    hostVerified: true,

    title: 'Botanical Watercolor',
    shortDescription:
      'Paint seasonal herbs and garden produce on cold-press cotton paper with artist Clara Reyes.',
    description:
      'Slow down with direct-observation botanical painting using fresh rosemary, figs, and seasonal clippings gathered that morning. Learn delicate wet-on-wet layering, color mixing for muted natural greens, and fine brush control to complete two framed-ready studies.',
    category: 'Painting',
    tags: ['Watercolor', 'Botanical', 'All Levels'],
    skillLevel: 'All Levels',

    dateDisplay: 'SUN, OCT 25 · 11:00 AM',
    timeRangeDisplay: '11:00 AM – 1:30 PM',
    fullDateDisplay: 'Sunday, Oct 25 · 11:00 AM – 1:30 PM',
    startAtIso: '2027-10-25T11:00:00.000Z',
    endAtIso: '2027-10-25T13:30:00.000Z',
    timezone: 'America/Los_Angeles',

    location: {
      venueName: 'Garden Press Atelier',
      address: '1024 SE Hawthorne Blvd, Floor 2',
      district: 'Buckman',
      city: 'Portland',
      directionsNote: 'Buzz #204 at the cedar door next to the florist.',
    },
    locationPhotos: [
      {
        url: '/images/botanical-watercolor.jpg',
        alt: 'Watercolor sketchbook and vintage palette set up on studio table',
        caption: 'Morning setup on cold-press 300gsm Arches sheets',
      },
      {
        url: '/images/studio-hearthstone.svg',
        alt: 'Bright daylight table setup',
        caption: 'South-facing studio loft bathed in soft daylight',
      },
    ],

    coverImage: '/images/botanical-watercolor.jpg',
    coverAlt: 'Open watercolor sketchbook with painted botanical herbs and vintage palette',
    includedItems: [
      'Two sheets of 300gsm cold-press cotton watercolor paper',
      'Shared artist-grade mineral watercolor pans and sable brushes',
      'Fresh botanical clippings and herbal tea throughout the session',
    ],

    price: 54,
    currency: 'USD',
    capacity: 12,
    bookedCount: 6,
    costPerEvent: 60,
    costPerAttendee: 8,

    status: 'published',
    isFeatured: true,
    showInPastShowcase: false,

    previousEditions: [
      {
        id: 'ed-bw-sep',
        editionLabel: 'Early Autumn Study',
        dateLabel: 'Sep 27',
        attendeeCount: 11,
        ratingAvg: 4.8,
        notes: 'Painted olive branches, blackberries, and pressed ferns from the Sunday market.',
        photos: [
          {
            url: '/images/botanical-watercolor.jpg',
            alt: 'Autumn herbs and figs watercolor sheet',
            caption: 'Student sketchbook page from Early Autumn Study',
          },
        ],
      },
    ],

    ratingAvg: 4.8,
    ratingCount: 22,
    createdAt: '2026-10-02T10:00:00.000Z',
  },
  {
    id: 'evt-linocut-printmaking',
    slug: 'linocut-printmaking',
    seriesId: 'series-linocut',
    hostId: 'host-copper',
    hostName: 'Daniel Okafor',
    hostStudio: 'Copperplate Collective',
    hostAvatarUrl: '/images/linocut-printmaking.jpg',
    hostBio:
      'Printmaker and book artist running a cooperative relief and etching studio in NW Industrial.',
    hostVerified: true,

    title: 'Linocut Printmaking',
    shortDescription:
      'Carve your own relief block and pull a small edition of hand-inked botanical prints.',
    description:
      'Design, transfer, and carve a custom 5×7 inch soft-cut linoleum block using precision gouges. You will roll oil-based terracotta and sage inks with brayers and hand-burnish a signed edition of six cotton rag prints—plus keep your reusable carved block.',
    category: 'Printmaking',
    tags: ['Relief Print', 'Carving', 'Beginner'],
    skillLevel: 'Beginner',

    dateDisplay: 'THU, OCT 29 · 6:30 PM',
    timeRangeDisplay: '6:30 PM – 9:00 PM',
    fullDateDisplay: 'Thursday, Oct 29 · 6:30 PM – 9:00 PM',
    startAtIso: '2027-10-29T18:30:00.000Z',
    endAtIso: '2027-10-29T21:00:00.000Z',
    timezone: 'America/Los_Angeles',

    location: {
      venueName: 'Copperplate Collective',
      address: '890 NW Flanders St',
      district: 'Pearl District',
      city: 'Portland',
      directionsNote: 'Ground floor loft with glass garage door.',
    },
    locationPhotos: [
      {
        url: '/images/linocut-printmaking.jpg',
        alt: 'Carved linocut block, prints, and brayer roller',
        caption: 'Inking bench with hand-carved botanical relief blocks',
      },
    ],

    coverImage: '/images/linocut-printmaking.jpg',
    coverAlt: 'Carved botanical linocut block beside terracotta and sage prints and brayer roller',
    includedItems: [
      'One 5×7 inch linoleum block and carving gouge set for studio use',
      'Cranfield oil-based botanical inks in terracotta, ochre, and sage',
      'Six sheets of deckle-edge cotton rag paper and drying sleeves',
    ],

    price: 62,
    currency: 'USD',
    capacity: 10,
    bookedCount: 8,
    costPerEvent: 75,
    costPerAttendee: 10,

    status: 'published',
    isFeatured: true,
    showInPastShowcase: false,

    previousEditions: [],

    ratingAvg: 4.9,
    ratingCount: 19,
    createdAt: '2026-10-03T10:00:00.000Z',
  },
  {
    id: 'evt-tapestry-weaving',
    slug: 'frame-loom-tapestry-weaving',
    seriesId: 'series-tapestry',
    hostId: 'host-loom',
    hostName: 'Nora Halvorsen',
    hostStudio: 'Loom & Linen Studio',
    hostAvatarUrl: '/images/tapestry-weaving.jpg',
    hostBio:
      'Textile artist weaving architectural wall hangings and naturally dyed merino wool textiles.',
    hostVerified: true,

    title: 'Frame Loom Tapestry Weaving',
    shortDescription:
      'Learn warping, plain weave, and textured rya knots using hand-dyed merino and cotton yarns.',
    description:
      'Discover the meditative rhythm of circular frame loom weaving. We will warp your wooden hoop together, experiment with tabby weave, soumak braids, and plush rya fringe, and leave with a finished wall hanging ready to display.',
    category: 'Textiles',
    tags: ['Weaving', 'Fiber Art', 'Beginner'],
    skillLevel: 'Beginner',

    dateDisplay: 'SAT, OCT 31 · 1:00 PM',
    timeRangeDisplay: '1:00 PM – 4:00 PM',
    fullDateDisplay: 'Saturday, Oct 31 · 1:00 PM – 4:00 PM',
    startAtIso: '2027-10-31T13:00:00.000Z',
    endAtIso: '2027-10-31T16:00:00.000Z',
    timezone: 'America/Los_Angeles',

    location: {
      venueName: 'Loom & Linen Studio',
      address: '215 NE Alberta St',
      district: 'Alberta Arts',
      city: 'Portland',
    },
    locationPhotos: [
      {
        url: '/images/tapestry-weaving.jpg',
        alt: 'Circular wooden tapestry loom with warm terracotta and ochre yarns',
        caption: 'Curated palette of locally spun merino and cotton yarns',
      },
    ],

    coverImage: '/images/tapestry-weaving.jpg',
    coverAlt: 'Overhead circular wooden frame loom with colorful geometric hand-woven tapestry',
    includedItems: [
      'Take-home 10-inch birch circular weaving loom and tapestry needle',
      'Curated bundle of hand-dyed merino wool, linen, and cotton roving',
      'Pattern guide for continuing weaving projects at home',
    ],

    price: 75,
    currency: 'USD',
    capacity: 10,
    bookedCount: 5,
    costPerEvent: 80,
    costPerAttendee: 16,

    status: 'published',
    isFeatured: false,
    showInPastShowcase: false,

    previousEditions: [],

    ratingAvg: 4.9,
    ratingCount: 15,
    createdAt: '2026-10-04T10:00:00.000Z',
  },
  {
    id: 'evt-walnut-spoon',
    slug: 'hand-carved-walnut-spoon',
    seriesId: 'series-spoon-carving',
    hostId: 'host-copper',
    hostName: 'Daniel Okafor',
    hostStudio: 'Timber & Grain Workshop',
    hostAvatarUrl: '/images/walnut-spoon.svg',
    hostBio:
      'Woodworker focused on heirloom kitchenware carved with traditional Scandinavian hand tools.',
    hostVerified: true,

    title: 'Hand-Carved Walnut Spoon',
    shortDescription:
      'Carve, hollow, and oil-finish a kitchen serving spoon from sustainably felled black walnut.',
    description:
      'Spend a focused Sunday morning learning safe knife grips, grain reading, and bowl hollowing with a hook knife. Each blank is rough-cut from sustainably felled Pacific Northwest black walnut so you can concentrate on shaping, sanding, and conditioning your spoon.',
    category: 'Woodcraft',
    tags: ['Carving', 'Walnut', 'All Levels'],
    skillLevel: 'All Levels',

    dateDisplay: 'SUN, NOV 1 · 10:30 AM',
    timeRangeDisplay: '10:30 AM – 1:30 PM',
    fullDateDisplay: 'Sunday, Nov 1 · 10:30 AM – 1:30 PM',
    startAtIso: '2027-11-01T10:30:00.000Z',
    endAtIso: '2027-11-01T13:30:00.000Z',
    timezone: 'America/Los_Angeles',

    location: {
      venueName: 'Timber & Grain Workshop',
      address: '1540 SE Stark St',
      district: 'Central Eastside',
      city: 'Portland',
    },
    locationPhotos: [
      {
        url: '/images/walnut-spoon.svg',
        alt: 'Carved walnut spoons with wood curls and carving gouge',
        caption: 'Hand-tool carving benches stocked with Mora knives and gouges',
      },
    ],

    coverImage: '/images/walnut-spoon.svg',
    coverAlt: 'Hand-carved black walnut serving spoon with wood curls and carving tool',
    includedItems: [
      'Rough-sawn Pacific Northwest black walnut spoon blank',
      'Use of straight sloyd knife, hook knife, leather thumb guard, and rasp',
      'Food-safe beeswax and raw linseed oil finish tin to take home',
    ],

    price: 82,
    currency: 'USD',
    capacity: 8,
    bookedCount: 5,
    costPerEvent: 70,
    costPerAttendee: 18,

    status: 'published',
    isFeatured: false,
    showInPastShowcase: false,

    previousEditions: [],

    ratingAvg: 5.0,
    ratingCount: 12,
    createdAt: '2026-10-05T10:00:00.000Z',
  },
  {
    id: 'evt-indigo-dyeing',
    slug: 'botanical-indigo-natural-dyeing',
    seriesId: 'series-indigo',
    hostId: 'host-loom',
    hostName: 'Nora Halvorsen',
    hostStudio: 'Madder Root Dye House',
    hostAvatarUrl: '/images/indigo-dyeing.svg',
    hostBio:
      'Natural dye researcher cultivating dye gardens of marigold, madder root, and Japanese indigo.',
    hostVerified: true,

    title: 'Botanical & Indigo Natural Dyeing',
    shortDescription:
      'Immerse linen napkins in warm madder, marigold, and organic indigo vats using shibori resist folds.',
    description:
      'An introduction to botanical color extraction and classic Japanese shibori folding and clamping techniques. You will dip a set of four organic Belgian linen napkins across warm madder terracotta, golden marigold, and living organic indigo vats.',
    category: 'Textiles',
    tags: ['Natural Dye', 'Shibori', 'Beginner'],
    skillLevel: 'Beginner',

    dateDisplay: 'WED, NOV 4 · 6:00 PM',
    timeRangeDisplay: '6:00 PM – 8:30 PM',
    fullDateDisplay: 'Wednesday, Nov 4 · 6:00 PM – 8:30 PM',
    startAtIso: '2027-11-04T18:00:00.000Z',
    endAtIso: '2027-11-04T20:30:00.000Z',
    timezone: 'America/Los_Angeles',

    location: {
      venueName: 'Madder Root Dye House',
      address: '3308 N Mississippi Ave',
      district: 'Mississippi District',
      city: 'Portland',
    },
    locationPhotos: [
      {
        url: '/images/indigo-dyeing.svg',
        alt: 'Folded linen napkins dyed in indigo, madder, and marigold',
        caption: 'Warm dye bath bench and drying line inside our studio garden',
      },
    ],

    coverImage: '/images/indigo-dyeing.svg',
    coverAlt: 'Folded naturally dyed linen napkins in indigo, terracotta madder, and marigold',
    includedItems: [
      'Set of four pre-scoured organic linen dinner napkins',
      'Access to warm madder root, marigold, and living indigo dye vats',
      'Printed natural dye recipe zine with care instructions',
    ],

    price: 64,
    currency: 'USD',
    capacity: 12,
    bookedCount: 5,
    costPerEvent: 85,
    costPerAttendee: 11,

    status: 'published',
    isFeatured: false,
    showInPastShowcase: false,

    previousEditions: [],

    ratingAvg: 4.8,
    ratingCount: 14,
    createdAt: '2026-10-06T10:00:00.000Z',
  },

  // --- EXPIRED / PAST EVENTS (Bottom Showcase) ---
  {
    id: 'evt-past-handbuilding-planters',
    slug: 'hand-built-terracotta-planters-sep',
    seriesId: 'series-wheel-throwing',
    hostId: 'host-maya',
    hostName: 'Maya Lin',
    hostStudio: 'Hearthstone Clay Studio',
    hostAvatarUrl: '/images/host-maya.jpg',
    hostBio:
      'Production potter for nine years specializing in wood-fired and slate-glazed tableware.',
    hostVerified: true,

    title: 'Hand-Built Clay Planters',
    shortDescription:
      'Slab-built architectural planters textured with botanical stamps and finished with drainage saucers.',
    description:
      'A cozy sold-out evening shaping modern terracotta and speckled stoneware planters using slab templates, slip decoration, and pressed dried eucalyptus leaves.',
    category: 'Clay',
    tags: ['Clay', 'Hand-Building', 'Beginner'],
    skillLevel: 'Beginner',

    dateDisplay: 'SAT, SEP 12 · 4:00 PM',
    timeRangeDisplay: '4:00 PM – 6:30 PM',
    fullDateDisplay: 'Saturday, Sep 12 · 4:00 PM – 6:30 PM',
    startAtIso: '2026-09-12T16:00:00.000Z',
    endAtIso: '2026-09-12T18:30:00.000Z',
    timezone: 'America/Los_Angeles',

    location: {
      venueName: 'Hearthstone Clay Studio',
      address: '418 Alder St, Suite 2B',
      district: 'Arts District',
      city: 'Portland',
    },
    locationPhotos: [
      {
        url: '/images/studio-hearthstone.svg',
        alt: 'Hearthstone Clay Studio worktables',
        caption: 'Evening lighting in the main hand-building studio',
      },
    ],

    coverImage: '/images/past-pottery-recap.svg',
    coverAlt: 'Finished handmade speckled stoneware bowls and planters on oak table',
    includedItems: [
      '3 lbs terracotta and speckled stoneware clay',
      'Botanical texture stamps and custom wooden slab guides',
      'Clear satin interior glaze and kiln firing',
    ],

    price: 58,
    currency: 'USD',
    capacity: 12,
    bookedCount: 12,
    costPerEvent: 80,
    costPerAttendee: 10,

    status: 'expired',
    isFeatured: false,
    showInPastShowcase: true,

    previousEditions: [],
    postEventRecap: {
      summary:
        'All 12 makers completed a footed planter and matching saucer. Pieces came out of the glaze kiln with gorgeous toasted clay speckles.',
      photos: [
        {
          url: '/images/past-pottery-recap.svg',
          alt: 'Kiln unload from Hand-Built Clay Planters',
          caption: 'Final glazed planters ready for studio pickup',
        },
        {
          url: '/images/wheel-throwing.jpg',
          alt: 'Stoneware textures and glaze samples',
          caption: 'Finished satin-slate glaze close-up',
        },
      ],
      publishedAt: '2026-09-28T10:00:00.000Z',
    },

    ratingAvg: 4.9,
    ratingCount: 11,
    createdAt: '2026-08-15T10:00:00.000Z',
  },
  {
    id: 'evt-past-summer-raku',
    slug: 'summer-stoneware-glazing-night',
    seriesId: 'series-wheel-throwing',
    hostId: 'host-maya',
    hostName: 'Maya Lin',
    hostStudio: 'Hearthstone Clay Studio',
    hostAvatarUrl: '/images/host-maya.jpg',
    hostBio:
      'Production potter for nine years specializing in wood-fired and slate-glazed tableware.',
    hostVerified: true,

    title: 'Stoneware Bowl Glazing Night',
    shortDescription:
      'Dip, brush, and layer mineral glazes on two bisque-fired stoneware bowls with local studio makers.',
    description:
      'An expressive glaze-lab evening teaching wax resist bands, poured overlaps, and oxide brushwork across two wheel-thrown soup bowls.',
    category: 'Pottery',
    tags: ['Pottery', 'Glazing', 'All Levels'],
    skillLevel: 'All Levels',

    dateDisplay: 'FRI, AUG 28 · 6:00 PM',
    timeRangeDisplay: '6:00 PM – 8:00 PM',
    fullDateDisplay: 'Friday, Aug 28 · 6:00 PM – 8:00 PM',
    startAtIso: '2026-08-28T18:00:00.000Z',
    endAtIso: '2026-08-28T20:00:00.000Z',
    timezone: 'America/Los_Angeles',

    location: {
      venueName: 'Hearthstone Clay Studio',
      address: '418 Alder St, Suite 2B',
      district: 'Arts District',
      city: 'Portland',
    },
    locationPhotos: [
      {
        url: '/images/wheel-throwing.jpg',
        alt: 'Glazed stoneware mugs and bowls',
        caption: 'Glaze test wall and sample mugs',
      },
    ],

    coverImage: '/images/wheel-throwing.jpg',
    coverAlt: 'Stoneware ceramic mugs dipped in slate glaze',
    includedItems: [
      'Two pre-thrown bisque-fired stoneware bowls',
      'Full access to 12 house-mixed mineral glazes',
      'Kiln firing and pickup notification',
    ],

    price: 72,
    currency: 'USD',
    capacity: 10,
    bookedCount: 10,
    costPerEvent: 85,
    costPerAttendee: 12,

    status: 'expired',
    isFeatured: false,
    showInPastShowcase: true,

    previousEditions: [],
    postEventRecap: {
      summary:
        'A lively evening of layered slate, celadon, and toasted iron glazes. Several guests returned for Wheel Throwing Basics.',
      photos: [
        {
          url: '/images/wheel-throwing.jpg',
          alt: 'Finished stoneware vessels',
          caption: 'Dipped stoneware results after cone 6 reduction firing',
        },
      ],
      publishedAt: '2026-09-09T10:00:00.000Z',
    },

    ratingAvg: 5.0,
    ratingCount: 9,
    createdAt: '2026-07-20T10:00:00.000Z',
  },
  {
    id: 'evt-past-harvest-watercolor',
    slug: 'pressed-flower-watercolor-journal',
    seriesId: 'series-botanical-watercolor',
    hostId: 'host-clara',
    hostName: 'Clara Reyes',
    hostStudio: 'Garden Press Atelier',
    hostAvatarUrl: '/images/botanical-watercolor.jpg',
    hostBio:
      'Botanical illustrator and educator working with mineral pigments and archival cotton papers.',
    hostVerified: true,

    title: 'Pressed Flower Watercolor Journal',
    shortDescription:
      'Hand-stitch a linen sketchbook and illustrate pressed garden blooms in luminous botanical washes.',
    description:
      'A gentle summer morning pairing simple pamphlet stitch bookbinding with observational watercolor washes inspired by herbarium specimens.',
    category: 'Painting',
    tags: ['Watercolor', 'Sketchbook', 'Beginner'],
    skillLevel: 'Beginner',

    dateDisplay: 'SUN, AUG 16 · 10:00 AM',
    timeRangeDisplay: '10:00 AM – 12:30 PM',
    fullDateDisplay: 'Sunday, Aug 16 · 10:00 AM – 12:30 PM',
    startAtIso: '2026-08-16T10:00:00.000Z',
    endAtIso: '2026-08-16T12:30:00.000Z',
    timezone: 'America/Los_Angeles',

    location: {
      venueName: 'Garden Press Atelier',
      address: '1024 SE Hawthorne Blvd, Floor 2',
      district: 'Buckman',
      city: 'Portland',
    },
    locationPhotos: [
      {
        url: '/images/botanical-watercolor.jpg',
        alt: 'Watercolor sketchbook spread',
        caption: 'Open herbal study spread',
      },
    ],

    coverImage: '/images/botanical-watercolor.jpg',
    coverAlt: 'Watercolor sketchbook with painted herbs and figs',
    includedItems: [
      'Hand-stitched cotton sketchbook materials',
      'Pressed seasonal botanical specimens',
      'Watercolor palette & fine brush use',
    ],

    price: 52,
    currency: 'USD',
    capacity: 12,
    bookedCount: 11,
    costPerEvent: 55,
    costPerAttendee: 7,

    status: 'expired',
    isFeatured: false,
    showInPastShowcase: true,

    previousEditions: [],
    postEventRecap: {
      summary: 'Every attendee left with a bound linen journal and two finished botanical plates.',
      photos: [
        {
          url: '/images/botanical-watercolor.jpg',
          alt: 'Finished sketchbook pages',
          caption: 'Completed herbarium journal spreads',
        },
      ],
      publishedAt: '2026-08-18T10:00:00.000Z',
    },

    ratingAvg: 4.9,
    ratingCount: 10,
    createdAt: '2026-07-05T10:00:00.000Z',
  },
];

export const SEED_BOOKINGS: Booking[] = [
  // Returning customer: Elena Vance (3 bookings with Maya Lin!)
  {
    id: 'bk-101',
    eventId: 'evt-past-summer-raku',
    eventTitle: 'Stoneware Bowl Glazing Night',
    eventDateDisplay: 'FRI, AUG 28 · 6:00 PM',
    hostId: 'host-maya',
    hostStudio: 'Hearthstone Clay Studio',
    category: 'Pottery',
    attendeeName: 'Elena Vance',
    attendeeEmail: 'elena@example.com',
    seats: 2,
    unitPrice: 72,
    totalAmount: 144,
    platformFee: 12,
    status: 'checked_in',
    ticketCode: 'KC-84B2A9',
    createdAt: '2026-08-10T14:20:00.000Z',
  },
  {
    id: 'bk-102',
    eventId: 'evt-past-handbuilding-planters',
    eventTitle: 'Hand-Built Clay Planters',
    eventDateDisplay: 'SAT, SEP 12 · 4:00 PM',
    hostId: 'host-maya',
    hostStudio: 'Hearthstone Clay Studio',
    category: 'Clay',
    attendeeName: 'Elena Vance',
    attendeeEmail: 'elena@example.com',
    seats: 1,
    unitPrice: 58,
    totalAmount: 58,
    platformFee: 5,
    status: 'checked_in',
    ticketCode: 'KC-92C4K1',
    createdAt: '2026-08-29T09:15:00.000Z',
  },
  {
    id: 'bk-103',
    eventId: 'evt-wheel-throwing',
    eventTitle: 'Wheel Throwing Basics',
    eventDateDisplay: 'SAT, OCT 24 · 2:00 PM',
    hostId: 'host-maya',
    hostStudio: 'Hearthstone Clay Studio',
    category: 'Pottery',
    attendeeName: 'Elena Vance',
    attendeeEmail: 'elena@example.com',
    seats: 2,
    unitPrice: 68,
    totalAmount: 136,
    platformFee: 11,
    status: 'confirmed',
    ticketCode: 'KC-47T8M2',
    createdAt: '2026-10-08T16:45:00.000Z',
  },
  // Returning customer: Marcus Chen (2 bookings with Maya Lin)
  {
    id: 'bk-104',
    eventId: 'evt-past-handbuilding-planters',
    eventTitle: 'Hand-Built Clay Planters',
    eventDateDisplay: 'SAT, SEP 12 · 4:00 PM',
    hostId: 'host-maya',
    hostStudio: 'Hearthstone Clay Studio',
    category: 'Clay',
    attendeeName: 'Marcus Chen',
    attendeeEmail: 'marcus.chen@example.com',
    seats: 2,
    unitPrice: 58,
    totalAmount: 116,
    platformFee: 9,
    status: 'checked_in',
    ticketCode: 'KC-31P6D5',
    createdAt: '2026-08-22T11:30:00.000Z',
  },
  {
    id: 'bk-105',
    eventId: 'evt-wheel-throwing',
    eventTitle: 'Wheel Throwing Basics',
    eventDateDisplay: 'SAT, OCT 24 · 2:00 PM',
    hostId: 'host-maya',
    hostStudio: 'Hearthstone Clay Studio',
    category: 'Pottery',
    attendeeName: 'Marcus Chen',
    attendeeEmail: 'marcus.chen@example.com',
    seats: 2,
    unitPrice: 68,
    totalAmount: 136,
    platformFee: 11,
    status: 'confirmed',
    ticketCode: 'KC-71W9X4',
    createdAt: '2026-10-11T19:00:00.000Z',
  },
  // Returning customer: Priya Patel
  {
    id: 'bk-106',
    eventId: 'evt-past-summer-raku',
    eventTitle: 'Stoneware Bowl Glazing Night',
    eventDateDisplay: 'FRI, AUG 28 · 6:00 PM',
    hostId: 'host-maya',
    hostStudio: 'Hearthstone Clay Studio',
    category: 'Pottery',
    attendeeName: 'Priya Patel',
    attendeeEmail: 'priya.p@example.com',
    seats: 2,
    unitPrice: 72,
    totalAmount: 144,
    platformFee: 12,
    status: 'checked_in',
    ticketCode: 'KC-66R2V8',
    createdAt: '2026-08-12T10:10:00.000Z',
  },
  {
    id: 'bk-107',
    eventId: 'evt-wheel-throwing',
    eventTitle: 'Wheel Throwing Basics',
    eventDateDisplay: 'SAT, OCT 24 · 2:00 PM',
    hostId: 'host-maya',
    hostStudio: 'Hearthstone Clay Studio',
    category: 'Pottery',
    attendeeName: 'Priya Patel',
    attendeeEmail: 'priya.p@example.com',
    seats: 1,
    unitPrice: 68,
    totalAmount: 68,
    platformFee: 5,
    status: 'confirmed',
    ticketCode: 'KC-55N3Q1',
    createdAt: '2026-10-14T12:00:00.000Z',
  },
  // Single booking customers
  {
    id: 'bk-108',
    eventId: 'evt-wheel-throwing',
    eventTitle: 'Wheel Throwing Basics',
    eventDateDisplay: 'SAT, OCT 24 · 2:00 PM',
    hostId: 'host-maya',
    hostStudio: 'Hearthstone Clay Studio',
    category: 'Pottery',
    attendeeName: 'Hannah Brooks',
    attendeeEmail: 'hannah.b@example.com',
    seats: 1,
    unitPrice: 68,
    totalAmount: 68,
    platformFee: 5,
    status: 'confirmed',
    ticketCode: 'KC-19H7L2',
    createdAt: '2026-10-15T15:25:00.000Z',
  },
  {
    id: 'bk-109',
    eventId: 'evt-past-handbuilding-planters',
    eventTitle: 'Hand-Built Clay Planters',
    eventDateDisplay: 'SAT, SEP 12 · 4:00 PM',
    hostId: 'host-maya',
    hostStudio: 'Hearthstone Clay Studio',
    category: 'Clay',
    attendeeName: 'Liam Morales',
    attendeeEmail: 'liam.m@example.com',
    seats: 4,
    unitPrice: 58,
    totalAmount: 232,
    platformFee: 19,
    status: 'checked_in',
    ticketCode: 'KC-42J5S8',
    createdAt: '2026-09-01T18:05:00.000Z',
  },
  {
    id: 'bk-110',
    eventId: 'evt-botanical-watercolor',
    eventTitle: 'Botanical Watercolor',
    eventDateDisplay: 'SUN, OCT 25 · 11:00 AM',
    hostId: 'host-clara',
    hostStudio: 'Garden Press Atelier',
    category: 'Painting',
    attendeeName: 'Sofia Rossi',
    attendeeEmail: 'sofia.r@example.com',
    seats: 2,
    unitPrice: 54,
    totalAmount: 108,
    platformFee: 9,
    status: 'confirmed',
    ticketCode: 'KC-28F4Y6',
    createdAt: '2026-10-13T10:40:00.000Z',
  },
  {
    id: 'bk-111',
    eventId: 'evt-linocut-printmaking',
    eventTitle: 'Linocut Printmaking',
    eventDateDisplay: 'THU, OCT 29 · 6:30 PM',
    hostId: 'host-copper',
    hostStudio: 'Copperplate Collective',
    category: 'Printmaking',
    attendeeName: 'Owen Park',
    attendeeEmail: 'owen.p@example.com',
    seats: 2,
    unitPrice: 62,
    totalAmount: 124,
    platformFee: 10,
    status: 'confirmed',
    ticketCode: 'KC-73K1B9',
    createdAt: '2026-10-16T08:50:00.000Z',
  },
];

export const SEED_EXPENSES: Expense[] = [
  {
    id: 'exp-1',
    hostId: 'host-maya',
    eventId: 'evt-past-summer-raku',
    eventTitle: 'Stoneware Bowl Glazing Night',
    label: 'Mineral glaze batch & cone 6 kiln cycle',
    category: 'Kiln Firing',
    amount: 145,
    createdAt: '2026-08-29T10:00:00.000Z',
  },
  {
    id: 'exp-2',
    hostId: 'host-maya',
    eventId: 'evt-past-handbuilding-planters',
    eventTitle: 'Hand-Built Clay Planters',
    label: 'Terracotta & speckled stoneware clay (50 lbs)',
    category: 'Materials',
    amount: 120,
    createdAt: '2026-09-10T10:00:00.000Z',
  },
  {
    id: 'exp-3',
    hostId: 'host-maya',
    eventId: 'evt-wheel-throwing',
    eventTitle: 'Wheel Throwing Basics',
    label: 'Studio assistant & wheel maintenance',
    category: 'Venue',
    amount: 95,
    createdAt: '2026-10-15T10:00:00.000Z',
  },
];
