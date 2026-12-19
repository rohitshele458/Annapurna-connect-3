import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "AnnapurnaConnect — Real-Time Bulk Surplus Food Rescue",
  description:
    "Connecting bulk food suppliers (messes, canteens, restaurants, cafes, banquet & corporate kitchens) with nearby NGOs and delivery partners to redistribute surplus cooked food quickly and safely.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#FFFDF9] text-[#2B1810] antialiased selection:bg-[#EA580C]/15 selection:text-[#2B1810]">
        <AuthProvider>
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <main className="flex-1">{children}</main>
            <footer className="border-t border-[#EADFD4] bg-[#FAF4EE]/80 py-10 text-sm text-[#6B4C3B]">
              <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center lg:px-8">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#EA580C] text-xs font-bold text-white">
                      A
                    </span>
                    <span className="font-semibold text-[#2B1810]">
                      AnnapurnaConnect
                    </span>
                    <span className="text-[#8A6B58]">
                      · Zero-Waste Bulk Food Rescue Network
                    </span>
                  </div>
                  <p className="text-xs text-[#7A5B49]">
                    Pune Campus &amp; Community Redistribution Corridor ·
                    support@annapurnaconnect.org
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-5 text-xs font-semibold">
                  <Link
                    href="/#about"
                    className="transition-colors hover:text-[#EA580C]"
                  >
                    About
                  </Link>
                  <Link
                    href="/#contact"
                    className="transition-colors hover:text-[#EA580C]"
                  >
                    Contact
                  </Link>
                  <Link
                    href="/privacy"
                    className="transition-colors hover:text-[#EA580C]"
                  >
                    Privacy Policy
                  </Link>
                  <Link
                    href="/terms"
                    className="transition-colors hover:text-[#EA580C]"
                  >
                    Terms
                  </Link>
                  <span className="hidden text-[#D8C7B8] sm:inline">|</span>
                  <a
                    href="https://github.com"
                    target="_blank"
                    rel="noreferrer"
                    className="transition-colors hover:text-[#EA580C]"
                  >
                    GitHub
                  </a>
                  <a
                    href="https://linkedin.com"
                    target="_blank"
                    rel="noreferrer"
                    className="transition-colors hover:text-[#EA580C]"
                  >
                    LinkedIn
                  </a>
                </div>
              </div>
            </footer>
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}
