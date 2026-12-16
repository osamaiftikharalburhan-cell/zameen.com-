import type {
  AreaUnit,
  PaymentMethod,
  ProjectStatus,
  PropertyStatus,
  PropertyType,
  Purpose,
  ReportReason,
} from "@prisma/client";

/** The platform's name. Change it here and it updates across the whole site. */
export const SITE_NAME = "Zameen.com";

/** Contact address shown in the footer. */
export const SUPPORT_EMAIL = "support@zameen.com";

/** Public base URL (no trailing slash). Used for canonical/Open Graph URLs and share links. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(
  /\/+$/,
  "",
);

export const CITIES = [
  "Lahore",
  "Karachi",
  "Islamabad",
  "Rawalpindi",
  "Faisalabad",
  "Multan",
  "Peshawar",
  "Quetta",
] as const;

export type City = (typeof CITIES)[number];

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  HOUSE: "House",
  FLAT: "Flat",
  PLOT: "Plot",
  COMMERCIAL: "Commercial",
  FARMHOUSE: "Farm House",
};

export const PROPERTY_TYPES = Object.keys(PROPERTY_TYPE_LABELS) as PropertyType[];

export const PURPOSE_LABELS: Record<Purpose, string> = {
  SALE: "For Sale",
  RENT: "For Rent",
};

/** Price presets (PKR) used by the search box, per purpose. */
export const PRICE_PRESETS: Record<Purpose, number[]> = {
  SALE: [
    2_500_000, 5_000_000, 10_000_000, 20_000_000, 30_000_000, 50_000_000, 100_000_000,
    200_000_000,
  ],
  RENT: [25_000, 50_000, 75_000, 100_000, 150_000, 250_000, 500_000, 1_000_000],
};

export const MAIN_NAV = [
  { label: "Buy", href: "/properties?purpose=SALE" },
  { label: "Rent", href: "/properties?purpose=RENT" },
  { label: "Projects", href: "/projects" },
  { label: "Pricing", href: "/pricing" },
] as const;

export const AREA_UNIT_OPTIONS: { value: AreaUnit; label: string }[] = [
  { value: "MARLA", label: "Marla" },
  { value: "KANAL", label: "Kanal" },
  { value: "SQFT", label: "Sq. Ft." },
  { value: "SQYD", label: "Sq. Yd." },
];

/** Types where bedrooms/bathrooms are required. Plots never have them. */
export const RESIDENTIAL_TYPES: readonly PropertyType[] = ["HOUSE", "FLAT", "FARMHOUSE"];

export const PROPERTY_STATUS_LABELS: Record<PropertyStatus, string> = {
  PENDING: "Pending review",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  SOLD: "Sold",
};

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  UPCOMING: "Upcoming",
  ONGOING: "Ongoing",
  COMPLETED: "Completed",
};

export const PROJECT_STATUSES = Object.keys(PROJECT_STATUS_LABELS) as ProjectStatus[];

/** Gallery photos per project, not counting the cover. */
export const MAX_PROJECT_IMAGES = 10;

/** Map centre per city, used by the location picker. */
export const CITY_COORDINATES: Record<City, [number, number]> = {
  Lahore: [31.5204, 74.3587],
  Karachi: [24.8607, 67.0011],
  Islamabad: [33.6844, 73.0479],
  Rawalpindi: [33.5651, 73.0169],
  Faisalabad: [31.4504, 73.135],
  Multan: [30.1575, 71.5249],
  Peshawar: [34.0151, 71.5249],
  Quetta: [30.1798, 66.975],
};

/** Common localities per city for the locality picker ("Other" allows free text). */
export const LOCALITIES: Record<City, string[]> = {
  Lahore: [
    "Bahria Town", "Bedian Road", "Cantt", "DHA Phase 1", "DHA Phase 2", "DHA Phase 3",
    "DHA Phase 4", "DHA Phase 5", "DHA Phase 6", "DHA Phase 7", "DHA Phase 8", "Gulberg II",
    "Gulberg III", "Johar Town", "Lake City", "Model Town", "Valencia Town", "Wapda Town",
  ],
  Karachi: [
    "Bahria Town Karachi", "Clifton Block 2", "Clifton Block 5", "DHA Phase 6", "DHA Phase 8",
    "Gulistan-e-Jauhar", "Gulshan-e-Iqbal Block 13", "North Nazimabad", "PECHS Block 6",
    "Scheme 33", "Shahrah-e-Faisal",
  ],
  Islamabad: [
    "Bahria Enclave", "Blue Area", "DHA Phase 2", "E-11", "F-6", "F-7", "F-8", "F-10", "F-11",
    "G-11", "G-13", "Gulberg Greens", "Park Road",
  ],
  Rawalpindi: ["Bahria Town Phase 8", "Chaklala Scheme 3", "DHA Phase 1", "Saddar", "Satellite Town"],
  Faisalabad: ["Canal Road", "Citi Housing", "D Ground", "Madina Town", "Peoples Colony"],
  Multan: ["Bosan Road", "DHA Multan", "Gulgasht Colony", "Model Town", "Wapda Town"],
  Peshawar: ["DHA Peshawar", "Hayatabad", "Regi Model Town", "University Town"],
  Quetta: ["Cantt", "Jinnah Town", "Samungli Road", "Satellite Town"],
};

export const FEATURE_OPTIONS = [
  "Basement", "Lawn", "Servant Quarter", "Double Kitchen", "Solar Panels", "Possession",
  "Corner", "Park Facing", "Main Road", "Electricity", "Gas", "Water Supply", "Car Porch",
  "Car Parking", "Furnished", "Elevator", "Gym", "Swimming Pool", "Security",
  "Backup Generator", "Central AC", "Central Heating", "Boundary Wall", "Separate Entrance",
  "Gated Community", "Mosque Nearby", "Fiber Internet",
] as const;

export const MAX_PROPERTY_IMAGES = 10;

/** Listings shown per page on /properties and GET /api/properties. */
export const PROPERTIES_PAGE_SIZE = 12;

/** Most markers the map view loads at once (zoom in or add filters to see the rest). */
export const MAP_RESULTS_LIMIT = 500;

/** Centre of Pakistan, used when there's nothing better to focus a map on. */
export const PAKISTAN_CENTER: [number, number] = [30.3753, 69.3451];

/**
 * Square feet per area unit, used to compare areas listed in different units.
 * 1 Marla = 225 sq. ft. (the standard used by DHA / Bahria / most societies), 1 Kanal = 20 Marla.
 */
export const AREA_UNIT_SQFT: Record<AreaUnit, number> = {
  SQFT: 1,
  SQYD: 9,
  MARLA: 225,
  KANAL: 4500,
};

/** Plural headings for listing pages, e.g. "Houses for Sale in Lahore". */
export const PROPERTY_TYPE_PLURALS: Record<PropertyType, string> = {
  HOUSE: "Houses",
  FLAT: "Flats",
  PLOT: "Plots",
  COMMERCIAL: "Commercial Properties",
  FARMHOUSE: "Farm Houses",
};

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  FAKE_LISTING: "Fake or misleading listing",
  WRONG_PRICE: "Incorrect price",
  WRONG_DETAILS: "Wrong location, photos or details",
  ALREADY_SOLD: "Already sold or rented out",
  DUPLICATE: "Duplicate listing",
  OFFENSIVE: "Offensive or inappropriate content",
  OTHER: "Something else",
};

/** Most properties that can be compared side by side. */
export const MAX_COMPARE = 3;

// ─────────────────────────────────────────────────────────────
// Monetization (packages, featured boosts, payments)
// ─────────────────────────────────────────────────────────────

/** Listings an agent can have without a paid package. */
export const FREE_LISTING_LIMIT = 3;

/** How long one "Boost / Feature" keeps a listing featured. */
export const BOOST_DAYS = 7;

/** A PENDING payment older than this is treated as abandoned (and failed by the cron). */
export const PENDING_PAYMENT_TIMEOUT_MINUTES = 15;

/**
 * Listing statuses that use up the agent's listing limit. Sold listings don't
 * count; rejected ones do, because editing them sends them back for review.
 */
export const LIMITED_LISTING_STATUSES: readonly PropertyStatus[] = ["PENDING", "APPROVED", "REJECTED"];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  JAZZCASH: "JazzCash",
  EASYPAISA: "Easypaisa",
  BANK_TRANSFER: "Bank transfer",
  CARD: "Card",
  CASH: "Cash",
  MOCK: "Test payment (mock)",
};
