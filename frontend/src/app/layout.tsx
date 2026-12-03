
import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  metadataBase: new URL("https://amirthayogam.com"),
  title: "Amirtha Yogam Matrimony — Trusted Tamil & Indian Matchmaking",
  description: "Verified Tamil & Indian matrimonial matchmaking based in Aminjikarai, Chennai.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Amirtha Yogam Matrimony — Trusted Tamil & Indian Matchmaking",
    description: "Verified Tamil & Indian matrimonial matchmaking based in Aminjikarai, Chennai.",
    url: "https://amirthayogam.com/",
    siteName: "Amirtha Yogam Matrimony",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-ivory text-charcoal antialiased">
        <Navbar />
        <main className="flex-1">{children}</main>
        <footer className="bg-charcoal text-stone-300 py-10 mt-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 grid md:grid-cols-3 gap-8 text-sm">
            <div>
              <div className="font-serif-display font-bold text-white text-lg">Amirtha Yogam Matrimony</div>
              <p className="mt-2 text-stone-400">
                Trusted Tamil &amp; Indian Matchmaking · Proprietor: M. Saraswathi
              </p>
              <p className="mt-1 text-stone-400">
                <a href="https://amirthayogam.com" className="text-amber-300 hover:underline">amirthayogam.com</a>
              </p>
            </div>
            <div>
              <div className="font-semibold text-white mb-2">Chennai Office</div>
              <p className="text-stone-400">
                2/20 Parthasarathi Street, Ayyoo Naidu Colony, Aminjikarai, Chennai – 600029
              </p>
            </div>
            <div>
              <div className="font-semibold text-white mb-2">Contact</div>
              <p className="text-stone-400">Phone: 9176 400 700</p>
              <p className="text-stone-400">Email: Amirthayogam@gmail.com</p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
