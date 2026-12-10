import type { Metadata } from "next";
import { Azeret_Mono, Hanken_Grotesk } from "next/font/google";
import "./globals.css";

// One workhorse sans for the whole interface; a stamped mono only for numbers people compare
const hanken = Hanken_Grotesk({
  variable: "--font-hanken",
  subsets: ["latin"],
});

const azeret = Azeret_Mono({
  variable: "--font-azeret",
  subsets: ["latin"],
  weight: ["500", "600"],
});

export const metadata: Metadata = {
  title: "AI Visual Shopping",
  description: "Search 4,772 fashion products by photo instead of keywords.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${hanken.variable} ${azeret.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
