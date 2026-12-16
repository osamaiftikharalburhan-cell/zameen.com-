import { Geist_Mono, Inter, Plus_Jakarta_Sans } from "next/font/google";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

/**
 * CSS variables read by the Tailwind theme in globals.css (font-sans, font-heading,
 * font-mono). They must be set on <html>, because that is where font-sans is applied.
 */
export const fontVariables = `${inter.variable} ${plusJakartaSans.variable} ${geistMono.variable}`;
