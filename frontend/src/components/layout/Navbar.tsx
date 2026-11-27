"use client";

import { History, Mic } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function Navbar() {
  const pathname = usePathname();

  const navLinks = [
    { href: "/", label: "Studio" },
    { href: "/history", label: "History" },
  ];

  return (
    <header className="relative z-30 w-full px-4 pt-4 sm:px-8">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between rounded-full bg-[#09090b]/95 px-3 py-2 text-white shadow-[0_14px_36px_-10px_rgba(9,9,11,0.45)] backdrop-blur-md">
        <Link href="/" className="flex items-center gap-2.5 pl-1.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#ff5e2b] to-[#e63b12] shadow-inner">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-4 w-4 text-white"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            >
              <path d="M5 12h2M9 8v8M13 5v14M17 9v6M20 12h-1" />
            </svg>
          </span>
          <span className="text-sm font-semibold tracking-tight text-white">
            VaniStream
          </span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          {navLinks.map(({ href, label }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`text-[13px] font-medium transition-colors ${
                  active ? "text-white" : "text-zinc-300 hover:text-white"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href={pathname === "/history" ? "/" : "/history"}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-zinc-950 shadow-sm transition hover:bg-zinc-100"
          >
            {pathname === "/history" ? (
              <>
                <Mic className="h-3.5 w-3.5 text-[#f24e1e]" />
                <span>Live Studio</span>
              </>
            ) : (
              <>
                <History className="h-3.5 w-3.5 text-zinc-700" />
                <span>Dashboard</span>
              </>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
