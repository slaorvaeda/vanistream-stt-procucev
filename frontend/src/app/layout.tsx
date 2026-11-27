import type { Metadata } from "next";

import { BackendStatusBanner } from "@/components/layout/BackendStatusBanner";
import { Navbar } from "@/components/layout/Navbar";

import "./globals.css";

export const metadata: Metadata = {
  title: "VaniStream | AI Speech Studio for Multilingual Teams",
  description:
    "Real-time Hindi + English (Hinglish) Speech-to-Text studio with PostgreSQL history CRUD dashboard.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen w-full overflow-x-hidden bg-white text-[#111114] antialiased">
        <div className="aurora-hero relative min-h-screen w-full">
          <Navbar />
          <BackendStatusBanner />
          <main className="relative z-10 w-full">{children}</main>
        </div>
      </body>
    </html>
  );
}
