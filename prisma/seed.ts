import {
  AreaUnit,
  PrismaClient,
  PropertyStatus,
  PropertyType,
  Purpose,
  Role,
  type Prisma,
} from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const SEED_PASSWORD = "Password@123";

type SeedProperty = {
  title: string;
  description: string;
  purpose: Purpose;
  type: PropertyType;
  price: bigint;
  area: number;
  areaUnit: AreaUnit;
  bedrooms: number | null;
  bathrooms: number | null;
  city: "Lahore" | "Karachi" | "Islamabad";
  locality: string;
  address: string;
  latitude: number;
  longitude: number;
  features: string[];
  isFeatured?: boolean;
  isVerified?: boolean;
  status?: PropertyStatus;
};

const properties: SeedProperty[] = [
  // ───────────── Lahore ─────────────
  {
    title: "10 Marla Modern House in DHA Phase 6",
    description:
      "Brand new double-storey house with imported fittings, spacious lawn and basement. Close to park, mosque and commercial area.",
    purpose: Purpose.SALE,
    type: PropertyType.HOUSE,
    price: 65_000_000n,
    area: 10,
    areaUnit: AreaUnit.MARLA,
    bedrooms: 5,
    bathrooms: 6,
    city: "Lahore",
    locality: "DHA Phase 6",
    address: "Block C, DHA Phase 6, Lahore",
    latitude: 31.4697,
    longitude: 74.4486,
    features: ["Basement", "Lawn", "Servant Quarter", "Double Kitchen", "Solar Panels"],
    isFeatured: true,
    isVerified: true,
  },
  {
    title: "1 Kanal Residential Plot in Bahria Town",
    description:
      "Possession-ready 1 kanal plot on 50 ft road, all dues clear. Ideal for building your dream home.",
    purpose: Purpose.SALE,
    type: PropertyType.PLOT,
    price: 42_000_000n,
    area: 1,
    areaUnit: AreaUnit.KANAL,
    bedrooms: null,
    bathrooms: null,
    city: "Lahore",
    locality: "Bahria Town",
    address: "Overseas A Block, Bahria Town, Lahore",
    latitude: 31.3687,
    longitude: 74.1856,
    features: ["Possession", "Corner", "Park Facing", "Electricity", "Gas"],
  },
  {
    title: "2 Bed Luxury Apartment for Rent in Gulberg",
    description:
      "Fully furnished apartment with 24/7 security, backup generator, gym and rooftop pool. Walking distance to MM Alam Road.",
    purpose: Purpose.RENT,
    type: PropertyType.FLAT,
    price: 180_000n,
    area: 1400,
    areaUnit: AreaUnit.SQFT,
    bedrooms: 2,
    bathrooms: 2,
    city: "Lahore",
    locality: "Gulberg III",
    address: "Main Boulevard, Gulberg III, Lahore",
    latitude: 31.5165,
    longitude: 74.3486,
    features: ["Furnished", "Elevator", "Gym", "Swimming Pool", "Backup Generator"],
    isVerified: true,
  },
  {
    title: "5 Marla House for Sale in Johar Town",
    description:
      "Well-maintained 5 marla house near Emporium Mall. Great for small families, close to schools and hospitals.",
    purpose: Purpose.SALE,
    type: PropertyType.HOUSE,
    price: 24_500_000n,
    area: 5,
    areaUnit: AreaUnit.MARLA,
    bedrooms: 3,
    bathrooms: 3,
    city: "Lahore",
    locality: "Johar Town",
    address: "Block J, Johar Town, Lahore",
    latitude: 31.4697,
    longitude: 74.2728,
    features: ["Tiled Flooring", "Car Porch", "Gas", "Water Supply"],
  },
  {
    title: "Commercial Shop on Main Road in Model Town",
    description:
      "Ground floor shop on busy main road with high footfall. Suitable for retail, pharmacy or bank branch.",
    purpose: Purpose.SALE,
    type: PropertyType.COMMERCIAL,
    price: 38_000_000n,
    area: 600,
    areaUnit: AreaUnit.SQFT,
    bedrooms: null,
    bathrooms: 1,
    city: "Lahore",
    locality: "Model Town",
    address: "Link Road, Model Town, Lahore",
    latitude: 31.4834,
    longitude: 74.3256,
    features: ["Main Road", "Parking", "Ground Floor"],
  },
  {
    title: "4 Kanal Farmhouse on Bedian Road",
    description:
      "Beautiful farmhouse with swimming pool, lush green lawns and fruit trees. Perfect for weekends and events.",
    purpose: Purpose.SALE,
    type: PropertyType.FARMHOUSE,
    price: 120_000_000n,
    area: 4,
    areaUnit: AreaUnit.KANAL,
    bedrooms: 4,
    bathrooms: 5,
    city: "Lahore",
    locality: "Bedian Road",
    address: "Bedian Road, Lahore",
    latitude: 31.4278,
    longitude: 74.4721,
    features: ["Swimming Pool", "Lawn", "Fruit Trees", "Boundary Wall", "Servant Quarter"],
    isFeatured: true,
  },
  {
    title: "1 Kanal Upper Portion for Rent in DHA Phase 5",
    description:
      "Separate entrance upper portion with 3 bedrooms, TV lounge and kitchen. Ideal for small families.",
    purpose: Purpose.RENT,
    type: PropertyType.HOUSE,
    price: 150_000n,
    area: 1,
    areaUnit: AreaUnit.KANAL,
    bedrooms: 3,
    bathrooms: 3,
    city: "Lahore",
    locality: "DHA Phase 5",
    address: "Block D, DHA Phase 5, Lahore",
    latitude: 31.4627,
    longitude: 74.4086,
    features: ["Separate Entrance", "Gas", "Electricity", "Car Parking"],
    status: PropertyStatus.PENDING,
  },
  // ───────────── Karachi ─────────────
  {
    title: "500 Sq. Yd Bungalow in DHA Phase 8",
    description:
      "Elegant architect-designed bungalow with 6 bedrooms, home theatre and sea breeze. Prime location in DHA Phase 8.",
    purpose: Purpose.SALE,
    type: PropertyType.HOUSE,
    price: 220_000_000n,
    area: 500,
    areaUnit: AreaUnit.SQYD,
    bedrooms: 6,
    bathrooms: 7,
    city: "Karachi",
    locality: "DHA Phase 8",
    address: "Khayaban-e-Ittehad, DHA Phase 8, Karachi",
    latitude: 24.7926,
    longitude: 67.0655,
    features: ["Home Theatre", "Basement", "Lawn", "Servant Quarter", "Central AC"],
    isFeatured: true,
    isVerified: true,
  },
  {
    title: "3 Bed Sea-Facing Apartment in Clifton",
    description:
      "Sea-facing apartment in a premium high-rise with panoramic views, covered parking and 24/7 security.",
    purpose: Purpose.SALE,
    type: PropertyType.FLAT,
    price: 85_000_000n,
    area: 2200,
    areaUnit: AreaUnit.SQFT,
    bedrooms: 3,
    bathrooms: 4,
    city: "Karachi",
    locality: "Clifton Block 2",
    address: "Clifton Block 2, Karachi",
    latitude: 24.8138,
    longitude: 67.0299,
    features: ["Sea View", "Elevator", "Covered Parking", "Security", "Backup Generator"],
    isVerified: true,
  },
  {
    title: "250 Sq. Yd Villa in Bahria Town Karachi",
    description:
      "Precinct villa with modern design, near Grand Jamia Mosque and theme park. Ready to move.",
    purpose: Purpose.SALE,
    type: PropertyType.HOUSE,
    price: 32_000_000n,
    area: 250,
    areaUnit: AreaUnit.SQYD,
    bedrooms: 3,
    bathrooms: 4,
    city: "Karachi",
    locality: "Bahria Town Karachi",
    address: "Precinct 10, Bahria Town Karachi",
    latitude: 25.0101,
    longitude: 67.3094,
    features: ["Gated Community", "Park", "Mosque Nearby", "Security"],
  },
  {
    title: "2 Bed Flat for Rent in Gulshan-e-Iqbal",
    description:
      "Second floor flat with lift, near University Road. Water and gas available, family building.",
    purpose: Purpose.RENT,
    type: PropertyType.FLAT,
    price: 55_000n,
    area: 1100,
    areaUnit: AreaUnit.SQFT,
    bedrooms: 2,
    bathrooms: 2,
    city: "Karachi",
    locality: "Gulshan-e-Iqbal Block 13",
    address: "Block 13-D, Gulshan-e-Iqbal, Karachi",
    latitude: 24.9214,
    longitude: 67.0928,
    features: ["Elevator", "Gas", "Water Supply", "Family Building"],
  },
  {
    title: "Office Floor for Rent on Shahrah-e-Faisal",
    description:
      "Fully finished corporate office floor with central air conditioning, reception area and dedicated parking.",
    purpose: Purpose.RENT,
    type: PropertyType.COMMERCIAL,
    price: 650_000n,
    area: 5000,
    areaUnit: AreaUnit.SQFT,
    bedrooms: null,
    bathrooms: 4,
    city: "Karachi",
    locality: "Shahrah-e-Faisal",
    address: "Shahrah-e-Faisal, PECHS, Karachi",
    latitude: 24.8607,
    longitude: 67.0817,
    features: ["Central AC", "Parking", "Elevator", "Backup Generator", "Fiber Internet"],
    isFeatured: true,
  },
  {
    title: "120 Sq. Yd Plot in Scheme 33",
    description: "Leased plot in a developed society with all utilities available. Investment opportunity.",
    purpose: Purpose.SALE,
    type: PropertyType.PLOT,
    price: 9_500_000n,
    area: 120,
    areaUnit: AreaUnit.SQYD,
    bedrooms: null,
    bathrooms: null,
    city: "Karachi",
    locality: "Scheme 33",
    address: "Sector 18-A, Scheme 33, Karachi",
    latitude: 24.9518,
    longitude: 67.1564,
    features: ["Leased", "Electricity", "Gas", "Water Supply"],
  },
  {
    title: "400 Sq. Yd House in PECHS",
    description: "Old construction house on prime land, ideal for rebuilding. Near Tariq Road shopping area.",
    purpose: Purpose.SALE,
    type: PropertyType.HOUSE,
    price: 95_000_000n,
    area: 400,
    areaUnit: AreaUnit.SQYD,
    bedrooms: 5,
    bathrooms: 4,
    city: "Karachi",
    locality: "PECHS Block 6",
    address: "Block 6, PECHS, Karachi",
    latitude: 24.8697,
    longitude: 67.0627,
    features: ["Corner", "Lawn", "Car Porch"],
    status: PropertyStatus.SOLD,
  },
  // ───────────── Islamabad ─────────────
  {
    title: "1 Kanal Luxury House in F-7",
    description:
      "Elegant house in the heart of Islamabad with Margalla Hills view, near Jinnah Super Market.",
    purpose: Purpose.SALE,
    type: PropertyType.HOUSE,
    price: 450_000_000n,
    area: 1,
    areaUnit: AreaUnit.KANAL,
    bedrooms: 6,
    bathrooms: 7,
    city: "Islamabad",
    locality: "F-7",
    address: "Street 15, F-7/2, Islamabad",
    latitude: 33.7216,
    longitude: 73.0551,
    features: ["Margalla View", "Basement", "Lawn", "Servant Quarter", "Central Heating"],
    isFeatured: true,
    isVerified: true,
  },
  {
    title: "2 Bed Apartment for Rent in E-11",
    description: "Modern apartment in a gated complex with gym, mosque and children's play area.",
    purpose: Purpose.RENT,
    type: PropertyType.FLAT,
    price: 110_000n,
    area: 1250,
    areaUnit: AreaUnit.SQFT,
    bedrooms: 2,
    bathrooms: 2,
    city: "Islamabad",
    locality: "E-11",
    address: "E-11/2, Islamabad",
    latitude: 33.6996,
    longitude: 72.9744,
    features: ["Gym", "Elevator", "Security", "Play Area"],
  },
  {
    title: "8 Marla Plot in DHA Phase 2 Islamabad",
    description: "Sector E plot with possession, near GT Road access. Great investment potential.",
    purpose: Purpose.SALE,
    type: PropertyType.PLOT,
    price: 16_000_000n,
    area: 8,
    areaUnit: AreaUnit.MARLA,
    bedrooms: null,
    bathrooms: null,
    city: "Islamabad",
    locality: "DHA Phase 2",
    address: "Sector E, DHA Phase 2, Islamabad",
    latitude: 33.5296,
    longitude: 73.1572,
    features: ["Possession", "Electricity", "Gas"],
  },
  {
    title: "7 Marla House in G-13",
    description: "Recently renovated house near Srinagar Highway and metro bus station.",
    purpose: Purpose.SALE,
    type: PropertyType.HOUSE,
    price: 48_000_000n,
    area: 7,
    areaUnit: AreaUnit.MARLA,
    bedrooms: 4,
    bathrooms: 4,
    city: "Islamabad",
    locality: "G-13",
    address: "G-13/1, Islamabad",
    latitude: 33.6513,
    longitude: 72.9667,
    features: ["Renovated", "Car Porch", "Gas", "Near Metro"],
  },
  {
    title: "Commercial Plaza Shop in Blue Area",
    description: "Ground floor commercial unit in Blue Area with excellent visibility on Jinnah Avenue.",
    purpose: Purpose.SALE,
    type: PropertyType.COMMERCIAL,
    price: 75_000_000n,
    area: 800,
    areaUnit: AreaUnit.SQFT,
    bedrooms: null,
    bathrooms: 1,
    city: "Islamabad",
    locality: "Blue Area",
    address: "Jinnah Avenue, Blue Area, Islamabad",
    latitude: 33.7104,
    longitude: 73.0592,
    features: ["Main Road", "Ground Floor", "Parking", "Elevator"],
  },
  {
    title: "2 Kanal Farmhouse in Park Road",
    description: "Peaceful farmhouse with hill views, gazebo and orchard. 15 minutes from Islamabad Expressway.",
    purpose: Purpose.RENT,
    type: PropertyType.FARMHOUSE,
    price: 350_000n,
    area: 2,
    areaUnit: AreaUnit.KANAL,
    bedrooms: 3,
    bathrooms: 3,
    city: "Islamabad",
    locality: "Park Road",
    address: "Park Road, Chak Shahzad, Islamabad",
    latitude: 33.6609,
    longitude: 73.1426,
    features: ["Orchard", "Gazebo", "Hill View", "Boundary Wall"],
    status: PropertyStatus.REJECTED,
  },
];

const packages: Prisma.PackageCreateInput[] = [
  { name: "Basic", price: 2_500, durationDays: 30, maxListings: 5, featuredSlots: 0 },
  { name: "Standard", price: 7_500, durationDays: 30, maxListings: 25, featuredSlots: 3 },
  { name: "Premium", price: 20_000, durationDays: 90, maxListings: 100, featuredSlots: 15 },
];

// Unsplash photo IDs grouped by property type. Every ID was checked to return
// HTTP 200 and to actually show that kind of property.
const IMAGE_POOLS: Record<PropertyType, string[]> = {
  // Modern house / villa exteriors
  HOUSE: [
    "1600596542815-ffad4c1539a9",
    "1600585154340-be6161a56a0c",
    "1580587771525-78b9dba3b914",
    "1613490493576-7fde63acd811",
    "1600047509807-ba8f99d2cdde",
    "1568605114967-8130f3a36994",
  ],
  // Apartment buildings and apartment interiors
  FLAT: [
    "1545324418-cc1a3fa10c00",
    "1522708323590-d24dbb6b0267",
    "1515263487990-61b07816b324",
    "1560448204-e02f11c3d0e2",
    "1460317442991-0ec209397118",
    "1493809842364-78817add7ffb",
  ],
  // Open land / fields
  PLOT: [
    "1495107334309-fcf20504a5ab",
    "1500382017468-9049fed747ef",
    "1560493676-04071c5f467b",
    "1586771107445-d3ca888129ff",
    "1501854140801-50d01698950b",
  ],
  // Office buildings, office interiors and shops
  COMMERCIAL: [
    "1486406146926-c627a92ad1ab",
    "1497366811353-6870744d04b2",
    "1441986300917-64674bd600d8",
    "1497366216548-37526070297c",
    "1604719312566-8912e9227c6a",
    "1577412647305-991150c7d163",
  ],
  // Farmhouses / country houses with lawns
  FARMHOUSE: [
    "1416331108676-a22ccb276e35",
    "1599809275671-b5942cabc7a2",
    "1444858291040-58f756a3bdd6",
    "1583608205776-bfd35f0d9f83",
    "1570129477492-45c003edd2be",
    "1500076656116-558758c991c1",
  ],
};

function unsplashUrl(photoId: string): string {
  return `https://images.unsplash.com/photo-${photoId}?w=1200&q=80&auto=format&fit=crop`;
}

/**
 * Picks `count` images from the type's pool. `nth` is how many properties of this
 * type came before, so each listing starts at a different photo (the cover) and
 * gets a different combination.
 */
function imageUrls(type: PropertyType, nth: number, count: number): string[] {
  const pool = IMAGE_POOLS[type];
  return Array.from({ length: count }, (_, i) => unsplashUrl(pool[(nth + i) % pool.length]!));
}

async function main(): Promise<void> {
  console.log("🌱 Clearing existing data...");
  // Delete in dependency order (children first).
  await prisma.$transaction([
    prisma.payment.deleteMany(),
    prisma.subscription.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.inquiry.deleteMany(),
    prisma.favorite.deleteMany(),
    prisma.propertyImage.deleteMany(),
    prisma.property.deleteMany(),
    prisma.agency.deleteMany(),
    prisma.package.deleteMany(),
    prisma.user.deleteMany(),
  ]);

  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 10);

  console.log("👤 Creating users...");
  const admin = await prisma.user.create({
    data: {
      name: "Admin User",
      email: "admin@realestate.pk",
      phone: "+923001234567",
      passwordHash,
      role: Role.ADMIN,
      isVerified: true,
    },
  });

  const agent = await prisma.user.create({
    data: {
      name: "Ahmed Raza",
      email: "agent@realestate.pk",
      phone: "+923211234567",
      passwordHash,
      role: Role.AGENT,
      isVerified: true,
      agency: {
        create: {
          name: "Raza Estate & Builders",
          description: "Trusted property dealers serving Lahore, Karachi and Islamabad since 2010.",
        },
      },
    },
  });

  const buyer = await prisma.user.create({
    data: {
      name: "Fatima Khan",
      email: "buyer@realestate.pk",
      phone: "+923331234567",
      passwordHash,
      role: Role.BUYER,
    },
  });

  console.log("📦 Creating packages...");
  const createdPackages = await Promise.all(
    packages.map((data) => prisma.package.create({ data })),
  );

  const standard = createdPackages.find((p) => p.name === "Standard");
  if (standard) {
    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + standard.durationDays);

    const subscription = await prisma.subscription.create({
      data: {
        userId: agent.id,
        packageId: standard.id,
        startDate,
        endDate,
        status: "ACTIVE",
      },
    });

    await prisma.payment.create({
      data: {
        userId: agent.id,
        amount: standard.price,
        method: "JAZZCASH",
        status: "COMPLETED",
        provider: "seed",
        reference: "SEED-JC-0001",
        packageId: standard.id,
        subscriptionId: subscription.id,
      },
    });
  }

  console.log("🏠 Creating properties...");
  const featuredUntil = new Date();
  featuredUntil.setDate(featuredUntil.getDate() + 30);

  const createdProperties = [];
  const typeCounts: Partial<Record<PropertyType, number>> = {};
  for (const p of properties) {
    const { isFeatured = false, isVerified = false, status = PropertyStatus.APPROVED, ...rest } = p;
    const nthOfType = typeCounts[p.type] ?? 0;
    typeCounts[p.type] = nthOfType + 1;
    const created = await prisma.property.create({
      data: {
        ...rest,
        status,
        isFeatured,
        featuredUntil: isFeatured ? featuredUntil : null,
        isVerified,
        views: Math.floor(Math.random() * 500),
        ownerId: agent.id,
        images: {
          create: imageUrls(p.type, nthOfType, 3).map((url, order) => ({ url, order })),
        },
      },
    });
    createdProperties.push(created);
  }

  console.log("💬 Creating sample favorites, inquiries and notifications...");
  const [first, second] = createdProperties;
  if (first && second) {
    await prisma.favorite.createMany({
      data: [
        { userId: buyer.id, propertyId: first.id },
        { userId: buyer.id, propertyId: second.id },
      ],
    });

    await prisma.inquiry.create({
      data: {
        propertyId: first.id,
        buyerId: buyer.id,
        message: "Assalam o Alaikum, is this property still available? I would like to schedule a visit.",
        phone: buyer.phone ?? "+923331234567",
      },
    });

    await prisma.notification.createMany({
      data: [
        {
          userId: agent.id,
          title: "New inquiry received",
          body: `${buyer.name} sent an inquiry about "${first.title}".`,
        },
        {
          userId: admin.id,
          title: "Listing awaiting approval",
          body: "A new property listing is pending review.",
        },
      ],
    });
  }

  console.log(
    `✅ Seed complete: 3 users, ${createdPackages.length} packages, ${createdProperties.length} properties.`,
  );
  console.log(`   Login password for all seed users: ${SEED_PASSWORD}`);
}

main()
  .catch((error: unknown) => {
    console.error("❌ Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
