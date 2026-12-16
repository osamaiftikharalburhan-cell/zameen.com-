import { PrismaClient, ProjectStatus, type Prisma } from "@prisma/client";

/**
 * Adds sample projects for /projects. Run with: npm run db:seed:projects
 *
 * Insert only: it never deletes or changes anything. A project whose slug already
 * exists is skipped, so running it twice is safe and keeps edits made in /admin/projects.
 *
 * The projects, developers and prices are made up for demo purposes.
 */

const prisma = new PrismaClient();

function photo(id: string): string {
  return `https://images.unsplash.com/photo-${id}?w=1200&q=80&auto=format&fit=crop`;
}

const projects: Prisma.ProjectCreateManyInput[] = [
  {
    name: "Ravi Greens Residencia",
    slug: "ravi-greens-residencia",
    city: "Lahore",
    developerName: "Ravi Greens Developers",
    description:
      "A gated housing society off Raiwind Road with 5 Marla, 10 Marla and 1 Kanal residential plots. The master plan sets aside wide carpeted roads, a central park and a commercial boulevard.\n\nRoads, sewerage and street lights are finished in Blocks A and B, where families have started building. Development work is under way in Block C.",
    coverImage: photo("1640877268187-2fa6b2ed7a5f"),
    images: [photo("1602941525421-8f8b81d3edbb"), photo("1512917774080-9991f1c4c750")],
    startingPrice: 4_500_000n,
    status: ProjectStatus.ONGOING,
    paymentPlan:
      "5 Marla plot: PKR 45 Lakh\n20% down payment: PKR 9 Lakh\n36 monthly installments of PKR 75,000\n20% on possession: PKR 9 Lakh\n\nCorner, park facing and main boulevard plots carry a 10% extra charge.",
    amenities: [
      "Gated community",
      "Underground electricity",
      "Central park",
      "Jamia mosque",
      "School",
      "Commercial area",
      "24/7 security",
      "Sewerage system",
    ],
    latitude: 31.3925,
    longitude: 74.2376,
    isFeatured: true,
  },
  {
    name: "Gulberg Crown Apartments",
    slug: "gulberg-crown-apartments",
    city: "Lahore",
    developerName: "Crown Heights Builders",
    description:
      "A completed apartment building in Gulberg III with 1, 2 and 3 bedroom units, a short walk from the cafes and offices of MM Alam Road.\n\nEvery apartment has a fitted kitchen, double glazed windows and one reserved basement parking space. Units are ready to move in.",
    coverImage: photo("1551361415-69c87624334f"),
    images: [photo("1512914890251-2f96a9b0bbe2"), photo("1638454668466-e8dbd5462f20")],
    startingPrice: 24_500_000n,
    status: ProjectStatus.COMPLETED,
    paymentPlan:
      "1 bedroom apartment: PKR 2.45 Crore\n50% on booking: PKR 1.225 Crore\n50% on transfer, within 60 days: PKR 1.225 Crore",
    amenities: [
      "Elevators",
      "Basement parking",
      "Backup generator",
      "Gym",
      "Rooftop terrace",
      "CCTV security",
      "Fiber internet",
    ],
    latitude: 31.5106,
    longitude: 74.3512,
  },
  {
    name: "Seabreeze Towers",
    slug: "seabreeze-towers",
    city: "Karachi",
    developerName: "Arabian Coast Developers",
    description:
      "Three residential towers near the Clifton seafront, offering 2, 3 and 4 bedroom apartments. Upper floors look out over the Arabian Sea.\n\nThe main structure is complete and finishing work has started. Possession is planned in phases, starting with Tower A.",
    coverImage: photo("1689574666546-75e1036e55fb"),
    images: [photo("1675754965318-5d31291657d4"), photo("1663811397207-418a92396ad5"), photo("1561518778-5c94093e33dc")],
    startingPrice: 32_000_000n,
    status: ProjectStatus.ONGOING,
    paymentPlan:
      "2 bedroom apartment: PKR 3.2 Crore\n25% down payment: PKR 80 Lakh\n10 quarterly installments of PKR 16 Lakh\n25% on possession: PKR 80 Lakh",
    amenities: [
      "Swimming pool",
      "Gym",
      "Elevators",
      "Backup generator",
      "Covered parking",
      "Children's play area",
      "Prayer room",
      "24/7 security",
    ],
    latitude: 24.8076,
    longitude: 67.0299,
    isFeatured: true,
  },
  {
    name: "Indus Garden City",
    slug: "indus-garden-city",
    city: "Karachi",
    developerName: "Indus Land Company",
    description:
      "A new planned community near the M-9 Motorway with 120, 200 and 240 Sq. Yd. plots and a limited number of ready-built villas.\n\nBookings open soon. The first phase covers the main gate, the boulevard and the first two residential precincts.",
    coverImage: photo("1516156008625-3a9d6067fab5"),
    images: [photo("1600596542815-ffad4c1539a9"), photo("1672023732754-d11eb6e78d5e")],
    startingPrice: 2_800_000n,
    status: ProjectStatus.UPCOMING,
    paymentPlan:
      "120 Sq. Yd. plot: PKR 28 Lakh\n10% on booking: PKR 2.8 Lakh\n15% on confirmation: PKR 4.2 Lakh\n48 monthly installments of PKR 35,000: PKR 16.8 Lakh\n15% on possession: PKR 4.2 Lakh",
    amenities: [
      "Gated community",
      "Wide main boulevard",
      "Parks",
      "Mosque",
      "Water supply",
      "School",
      "Health clinic",
    ],
    latitude: 25.0262,
    longitude: 67.2581,
  },
  {
    name: "Margalla View Residences",
    slug: "margalla-view-residences",
    city: "Islamabad",
    developerName: "Capital Ridge Properties",
    description:
      "Low-rise apartments in E-11 set around landscaped gardens and a swimming pool, with views of the Margalla Hills.\n\nThe project is complete and occupied. A small number of 2 and 3 bedroom apartments are available directly from the developer.",
    coverImage: photo("1580041065738-e72023775cdc"),
    images: [photo("1515263487990-61b07816b324"), photo("1522708323590-d24dbb6b0267")],
    startingPrice: 27_500_000n,
    status: ProjectStatus.COMPLETED,
    paymentPlan: "2 bedroom apartment: PKR 2.75 Crore\n40% on booking: PKR 1.1 Crore\n60% on transfer: PKR 1.65 Crore",
    amenities: [
      "Swimming pool",
      "Landscaped gardens",
      "Elevators",
      "Backup generator",
      "Covered parking",
      "Community hall",
      "24/7 security",
    ],
    latitude: 33.6996,
    longitude: 72.9786,
    isFeatured: true,
  },
  {
    name: "Zephyr Hills Villas",
    slug: "zephyr-hills-villas",
    city: "Islamabad",
    developerName: "Zephyr Homes",
    description:
      "A boutique villa project near Park Road with 10 Marla and 1 Kanal homes in three modern designs. Each villa has a private lawn, a servant quarter and rooftop solar.\n\nPre-launch registration is open. Construction starts once the first phase is booked.",
    coverImage: photo("1600585154340-be6161a56a0c"),
    images: [photo("1613639727565-8e125f26114e"), photo("1491357492920-d2979986a84e")],
    startingPrice: 58_000_000n,
    status: ProjectStatus.UPCOMING,
    paymentPlan:
      "10 Marla villa: PKR 5.8 Crore\n20% on booking: PKR 1.16 Crore\n8 quarterly installments of PKR 43.5 Lakh: PKR 3.48 Crore\n20% on possession: PKR 1.16 Crore",
    amenities: ["Private lawn", "Solar panels", "Gated community", "Servant quarter", "Jogging track", "Mosque"],
    latitude: 33.6685,
    longitude: 73.1547,
  },
];

async function main(): Promise<void> {
  const { count } = await prisma.project.createMany({ data: projects, skipDuplicates: true });
  const skipped = projects.length - count;
  console.log(`✅ Added ${count} projects${skipped > 0 ? ` (${skipped} already existed and were left as they are)` : ""}.`);
}

main()
  .catch((error: unknown) => {
    console.error("❌ Could not add the sample projects:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
