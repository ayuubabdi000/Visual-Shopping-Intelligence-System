import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

// Inter carries the whole interface, from the wordmark to the fine print
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Visual Shopping Intelligence System",
  description: "Find fashion products from a photo. Upload a picture and see the most similar styles.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
