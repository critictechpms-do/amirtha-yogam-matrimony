"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { clearTokens, getAccessToken } from "@/lib/api";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [loggedIn, setLoggedIn] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setLoggedIn(Boolean(getAccessToken()));
  }, [pathname]);

  function handleLogout() {
    clearTokens();
    setLoggedIn(false);
    setMenuOpen(false);
    router.push("/");
  }

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-burgundy text-white flex items-center justify-center font-serif font-bold text-lg">
            அ
          </div>
          <div>
            <div className="font-serif font-bold text-base leading-tight text-burgundy">Amirtha Yogam</div>
            <div className="text-[11px] text-stone-500">அமிர்த யோகம் மேட்ரிமோனி</div>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-700">
          <Link href="/" className={`hover:text-burgundy transition ${pathname === "/" ? "text-burgundy font-semibold" : ""}`}>Home</Link>
          <Link href="/profiles" className={`hover:text-burgundy transition ${pathname === "/profiles" ? "text-burgundy font-semibold" : ""}`}>Browse Profiles</Link>
          <Link href="/register" className={`hover:text-burgundy transition ${pathname === "/register" ? "text-burgundy font-semibold" : ""}`}>Register / Profile</Link>
          <Link href="/dashboard" className={`hover:text-burgundy transition ${pathname === "/dashboard" ? "text-burgundy font-semibold" : ""}`}>Dashboard</Link>
          <Link href="/admin" className={`hover:text-burgundy transition ${pathname === "/admin" ? "text-burgundy font-semibold" : ""}`}>Admin</Link>
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {loggedIn ? (
            <>
              <Link
                href="/dashboard"
                className="px-4 py-2 rounded-xl border border-stone-300 text-stone-700 text-sm font-semibold hover:border-burgundy hover:text-burgundy transition"
              >
                My Account
              </Link>
              <button
                onClick={handleLogout}
                className="px-4 py-2 rounded-xl bg-stone-100 text-stone-700 text-sm font-semibold hover:bg-stone-200 transition"
              >
                Sign Out
              </button>
            </>
          ) : (
            <Link
              href="/register"
              className="px-4 py-2 rounded-xl bg-burgundy text-white text-sm font-semibold hover:bg-burgundy-dark transition"
            >
              Get Started
            </Link>
          )}
        </div>

        <button
          onClick={() => setMenuOpen((o) => !o)}
          className="md:hidden px-3 py-2 rounded-lg border border-stone-200 text-xs font-semibold text-stone-700"
          aria-label="Toggle menu"
        >
          {menuOpen ? "Close" : "Menu"}
        </button>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-stone-200 bg-white px-4 py-3 space-y-2 text-sm">
          <Link href="/" onClick={() => setMenuOpen(false)} className="block py-1.5 text-stone-700">Home</Link>
          <Link href="/profiles" onClick={() => setMenuOpen(false)} className="block py-1.5 text-stone-700">Browse Profiles</Link>
          <Link href="/register" onClick={() => setMenuOpen(false)} className="block py-1.5 text-stone-700">Register / Profile</Link>
          <Link href="/dashboard" onClick={() => setMenuOpen(false)} className="block py-1.5 text-stone-700">Dashboard</Link>
          <Link href="/admin" onClick={() => setMenuOpen(false)} className="block py-1.5 text-stone-700">Admin</Link>
          {loggedIn && (
            <button onClick={handleLogout} className="w-full text-left py-1.5 text-rose-700 font-semibold">
              Sign Out
            </button>
          )}
        </div>
      )}
    </header>
  );
}
