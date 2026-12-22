import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

// Inter carries the whole interface, from the wordmark to the fine print
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Muuqaal Store (Demo): shop with a photo",
  description:
    "A demo fashion store with visual search. Upload a photo and see the most similar products. Prices are simulated and nothing can be bought.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
