import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";

// One family for everything. Its width axis gives the condensed headlines and
// map labels, so there is no second typeface to pair.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
});

export const metadata: Metadata = {
  title: {
    default: "Country Finder",
    template: "%s · Country Finder",
  },
  description:
    "Learn all 197 countries on 23 maps: find each one on a blank map, name the one that is marked, or name them all from memory.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} h-full`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
