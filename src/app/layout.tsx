import type { Metadata } from "next";

import { auth } from "@/auth";
import { CompareBar } from "@/components/compare/compare-bar";
import { FavoritesProvider } from "@/components/favorites/favorites-provider";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { Toaster } from "@/components/ui/sonner";
import { SITE_NAME, SITE_URL } from "@/lib/constants";
import { fontVariables } from "@/lib/fonts";
import { prisma } from "@/lib/prisma";
import "./globals.css";

export const metadata: Metadata = {
  // Resolves relative canonical / Open Graph URLs.
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  openGraph: { type: "website", siteName: SITE_NAME },
  title: {
    default: `${SITE_NAME} — Buy, Sell & Rent Property in Pakistan`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "Find houses, plots, flats and commercial property for sale and rent across Pakistan.",
};

/** Favorite property ids of the signed-in user (empty when logged out). */
async function getFavoriteIds(userId: string | undefined): Promise<string[]> {
  if (!userId) return [];
  const rows = await prisma.favorite.findMany({
    where: { userId },
    select: { propertyId: true },
  });
  return rows.map((row) => row.propertyId);
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();
  const userId = session?.user?.id;
  const favoriteIds = await getFavoriteIds(userId);

  return (
    <html lang="en" className={fontVariables}>
      <body className="flex min-h-screen flex-col antialiased">
        {/* Keyed by user so logging in/out starts from that user's favorites. */}
        <FavoritesProvider key={userId ?? "guest"} isLoggedIn={!!userId} initialIds={favoriteIds}>
          <Navbar />
          <main className="flex flex-1 flex-col">{children}</main>
          <Footer />
          <CompareBar />
        </FavoritesProvider>
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}
