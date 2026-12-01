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
    "A blank map and a question: where is it? Learn all 197 countries on 23 maps, from small regions up to the whole world.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} h-full`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
