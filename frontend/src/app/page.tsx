"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  Crown,
  Footprints,
  Heart,
  HeartHandshake,
  IndianRupee,
  Lock,
  Music,
  PhoneCall,
  ScrollText,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  Sun,
} from "lucide-react";
import {
  createSubscriptionOrder,
  listPlans,
  submitEnquiry,
  verifySubscriptionPayment,
} from "@/lib/api";

interface PlanItem {
  id: number;
  name: string;
  price_inr: number;
  profile_view_limit: number;
  validity_days: number;
}

// The Next.js config sets NEXT_PUBLIC_BASE_PATH to the GitHub Pages
// repository prefix only during GitHub Actions builds. On Heroku and
// custom domains it is an empty string, so public images load from /images.
const imageBasePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const FALLBACK_PLANS: PlanItem[] = [
  { id: 1, name: "Free Registration", price_inr: 0, profile_view_limit: 0, validity_days: 365 },
  { id: 2, name: "Amirtha Basic", price_inr: 500, profile_view_limit: 10, validity_days: 90 },
  { id: 3, name: "Amirtha Premium", price_inr: 1500, profile_view_limit: 35, validity_days: 180 },
  { id: 4, name: "Amirtha Gold Assisted", price_inr: 3000, profile_view_limit: 100, validity_days: 365 },
];

const RASI_LIST = [
  { id: "Meenam", ta: "மீனம்", en: "Meenam", lord: "Guru (Jupiter)", stars: "Poorattathi 4, Uthirattathi, Revathi", element: "Water · Neer" },
  { id: "Mesham", ta: "மேஷம்", en: "Mesham", lord: "Sevvai (Mars)", stars: "Ashwini, Bharani, Karthigai 1", element: "Fire · Neruppu" },
  { id: "Rishabam", ta: "ரிஷபம்", en: "Rishabam", lord: "Sukran (Venus)", stars: "Karthigai 2-4, Rohini, Mrigashirsham 1-2", element: "Earth · Nilam" },
  { id: "Mithunam", ta: "மிதுனம்", en: "Mithunam", lord: "Budhan (Mercury)", stars: "Mrigashirsham 3-4, Thiruvathirai, Punarpoosam 1-3", element: "Air · Kaatru" },
  { id: "Kumbam", ta: "கும்பம்", en: "Kumbam", lord: "Sani (Saturn)", stars: "Avittam 3-4, Sathayam, Poorattathi 1-3", element: "Air · Kaatru" },
  { id: "Kadagam", ta: "கடகம்", en: "Kadagam", lord: "Chandran (Moon)", stars: "Punarpoosam 4, Poosam, Ayilyam", element: "Water · Neer" },
  { id: "Makaram", ta: "மகரம்", en: "Makaram", lord: "Sani (Saturn)", stars: "Uthiradam 2-4, Thiruvonam, Avittam 1-2", element: "Earth · Nilam" },
  { id: "Simmam", ta: "சிம்மம்", en: "Simmam", lord: "Sooriyan (Sun)", stars: "Magam, Pooram, Uthiram 1", element: "Fire · Neruppu" },
  { id: "Dhanusu", ta: "தனுசு", en: "Dhanusu", lord: "Guru (Jupiter)", stars: "Moolam, Pooradam, Uthiradam 1", element: "Fire · Neruppu" },
  { id: "Viruchigam", ta: "விருச்சிகம்", en: "Viruchigam", lord: "Sevvai (Mars)", stars: "Visakam 4, Anusham, Kettai", element: "Water · Neer" },
  { id: "Thulam", ta: "துலாம்", en: "Thulam", lord: "Sukran (Venus)", stars: "Chithirai 3-4, Swathi, Visakam 1-3", element: "Air · Kaatru" },
  { id: "Kanni", ta: "கன்னி", en: "Kanni", lord: "Budhan (Mercury)", stars: "Uthiram 2-4, Hastham, Chithirai 1-2", element: "Earth · Nilam" },
];

const KURAL_LIST = [
  {
    id: "kural45",
    label: "குறள் 45",
    badge: "திருக்குறள் · 45",
    ta: "“அன்பும் அறனும் உடைத்தாயின் இல்வாழ்க்கை பண்பும் பயனும் அது”",
    en: "“If family life is rooted in love and virtue, that itself is its grace and true fruit.”",
    note: "Tiruvalluvar · Illaraviyal",
  },
  {
    id: "kuruntokai40",
    label: "குறுந்தொகை",
    badge: "குறுந்தொகை · 40",
    ta: "“யாயும் ஞாயும் யாரா கியரோ... செம்புலப் பெயல்நீர் போல அன்புடை நெஞ்சம் தாம் கலந்தனவே”",
    en: "“Like red earth and pouring rain, our loving hearts have mingled into one.”",
    note: "Sangam Poetry · Sempulapeyalneerar",
  },
  {
    id: "kural78",
    label: "குறள் 78",
    badge: "திருக்குறள் · 78",
    ta: "“அன்பின் வழியது உயிர்நிலை அஃதிலார்க்கு என்புதோல் போர்த்த உடம்பு”",
    en: "“The seat of life is in love; a home filled with affection radiates eternal warmth.”",
    note: "Tiruvalluvar · Anbudaimai",
  },
];

const RITUAL_LIST = [
  {
    id: "nichayathartham",
    ta: "நிச்சயதார்த்தம்",
    en: "Nichayathartham",
    subtitle: "Sacred Betrothal & Thamboolam",
    desc: "Two respected families exchange auspicious Thamboolam, Lagna Patrika, and heartfelt blessings—marking the joyful beginning of a lifelong bond.",
    promise: "Every Amirtha Yogam profile includes full family & native place details so elders can connect with confidence.",
    Icon: ScrollText,
  },
  {
    id: "nadaswaram",
    ta: "மங்கள இசை",
    en: "Nadaswaram & Thavil",
    subtitle: "Auspicious Dawn Melodies",
    desc: "The divine resonance of Nadaswaram and Thavil fills the Kalyana Mandapam, inviting prosperity, joy, and harmony before the Muhurtham hour.",
    promise: "Guided personally by M. Saraswathi & Team from Aminjikarai, Chennai with warmth and cultural respect.",
    Icon: Music,
  },
  {
    id: "oonjal",
    ta: "ஊஞ்சல் & மாலை மாற்றல்",
    en: "Oonjal & Garland Exchange",
    subtitle: "Joyful Swing & Playful Unity",
    desc: "Seated on the flower-decked Oonjal swing while elders sing Laali songs, the bride and groom exchange fragrant Mallipoo & rose garlands thrice.",
    promise: "Mutual interest & private messaging let both families build genuine understanding before meeting.",
    Icon: Sparkles,
  },
  {
    id: "mangalyam",
    ta: "மாங்கல்ய தாரணம்",
    en: "Mangalya Dharanam",
    subtitle: "The Sacred Three Knots",
    desc: "At the auspicious Subha Muhurtham amidst Vedic chants, Akshatai blessings, and Ketti Melam, the sacred Thaali unites two souls forever.",
    promise: "100% admin-screened profiles ensure authenticity, dignity, and serious marriage intent.",
    Icon: HeartHandshake,
  },
  {
    id: "sapthapathi",
    ta: "சப்தபதி",
    en: "Sapthapathi (7 Steps)",
    subtitle: "Seven Vows of Companionship",
    desc: "Walking seven sacred steps together around the Agni—vowing nourishment, strength, prosperity, family joy, and lifelong friendship.",
    promise: "Partner expectations and lifestyle preferences are clearly captured in our 8-step profile wizard.",
    Icon: Footprints,
  },
  {
    id: "porutham",
    ta: "பத்து பொருத்தம்",
    en: "10 Porutham Harmony",
    subtitle: "Traditional Jathagam Alignment",
    desc: "From Dina and Gana to Rajju and Mahendram, traditional Tamil astrology helps families evaluate emotional, spiritual, and lifelong compatibility.",
    promise: "Dedicated Rasi, Nakshatra, Lagnam, Gothram & secure Jathagam PDF fields in every profile.",
    Icon: Sun,
  },
];

export default function HomePage() {
  const router = useRouter();
  const [plans, setPlans] = useState<PlanItem[]>(FALLBACK_PLANS);
  const [statusMsg, setStatusMsg] = useState<string>("");
  const [enquiry, setEnquiry] = useState({ name: "", phone: "", subject: "", message: "" });

  const [selectedKuralId, setSelectedKuralId] = useState("kural45");
  const [selectedRitualId, setSelectedRitualId] = useState("nichayathartham");
  const [selectedRasiId, setSelectedRasiId] = useState("Rishabam");
  const [brideRasi, setBrideRasi] = useState("Rishabam");
  const [groomRasi, setGroomRasi] = useState("Kadagam");

  const [searchGender, setSearchGender] = useState("All");
  const [searchLocation, setSearchLocation] = useState("All");
  const [searchTongue, setSearchTongue] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    listPlans()
      .then((res) => {
        if (res.results?.length) setPlans(res.results);
      })
      .catch(() => {});
  }, []);

  const activeKural = KURAL_LIST.find((k) => k.id === selectedKuralId) || KURAL_LIST[0];
  const activeRitual = RITUAL_LIST.find((r) => r.id === selectedRitualId) || RITUAL_LIST[0];
  const activeRasi = RASI_LIST.find((r) => r.id === selectedRasiId) || RASI_LIST[2];

  const bIdx = Math.max(0, RASI_LIST.findIndex((r) => r.id === brideRasi));
  const gIdx = Math.max(0, RASI_LIST.findIndex((r) => r.id === groomRasi));
  const diff = (gIdx - bIdx + 12) % 12;
  const scoreMap = [8.5, 6.5, 9.0, 9.5, 8.0, 7.0, 9.5, 6.5, 9.0, 8.5, 9.5, 7.5];
  const poruthamScore = scoreMap[diff] || 8.5;
  const poruthamCount = Math.round(poruthamScore);
  const poruthamVerdict =
    poruthamScore >= 9
      ? {
          label: "உத்தம பொருத்தம் · Uttama Match",
          color: "text-emerald-700 bg-emerald-50 border-emerald-200",
          note: "Strong Rajju, Dina & Rasi harmony—auspicious for family longevity and mutual warmth.",
        }
      : poruthamScore >= 8
        ? {
            label: "மத்திமம் மேல் · Very Good Match",
            color: "text-gold-dark bg-gold-light border-gold/40",
            note: "Favorable Gana & Rasiyathipathi alignment; elders may verify Nakshatra Padam details.",
          }
        : {
            label: "ஜாதகப் பார்வை தேவை · Consult Astrologer",
            color: "text-burgundy bg-burgundy-light border-burgundy/25",
            note: "Specific Nakshatra Padam & Lagnam chart review recommended for final confirmation.",
          };

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchGender !== "All") params.set("gender", searchGender);
    if (searchLocation !== "All") params.set("location", searchLocation);
    if (searchTongue !== "All") params.set("mother_tongue", searchTongue);
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    const qs = params.toString();
    router.push(qs ? `/profiles?${qs}` : "/profiles");
  }

  async function handleBuyPlan(plan: PlanItem) {
    if (plan.price_inr === 0) {
      router.push("/register");
      return;
    }
    try {
      setStatusMsg(`Creating order for ${plan.name}...`);
      const order = await createSubscriptionOrder(plan.id);
      const verified = await verifySubscriptionPayment({
        razorpay_order_id: order.order_id,
      });
      setStatusMsg(`${verified.plan_name} activated! Remaining views: ${verified.remaining_views}`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Please sign in first to activate a plan.");
    }
  }

  async function handleEnquiry(e: React.FormEvent) {
    e.preventDefault();
    try {
      await submitEnquiry(enquiry);
      setEnquiry({ name: "", phone: "", subject: "", message: "" });
      setStatusMsg("Enquiry submitted! Our Chennai office will reach out shortly.");
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Could not submit enquiry.");
    }
  }

  function renderRasiCell(id: string) {
    const r = RASI_LIST.find((x) => x.id === id);
    if (!r) return null;
    const isAct = activeRasi.id === id;
    return (
      <button
        key={r.id}
        type="button"
        onClick={() => setSelectedRasiId(r.id)}
        className={`rasi-box ${isAct ? "active ring-2 ring-gold/60" : "bg-white/95 text-charcoal"} p-2 sm:p-2.5 rounded-xl border border-gold/40 text-left flex flex-col justify-between min-h-[64px]`}
      >
        <span className="text-[11px] font-bold leading-tight">{r.ta}</span>
        <span className={`rasi-sub text-[10px] ${isAct ? "text-amber-200" : "text-stone-500"} font-medium`}>
          {r.en}
        </span>
      </button>
    );
  }

  return (
    <div className="pb-8">
      {/* 1. GRAND KALYANA MANDAPAM HERO (TAMIL HERITAGE GATEWAY) */}
      <section className="relative royal-hero-bg border-b-2 border-gold/50 overflow-hidden">
        <div className="pointer-events-none absolute inset-0 opacity-[0.11]" aria-hidden="true">
          <img src={`${imageBasePath}/images/heritage-2.jpg`} alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-ivory via-ivory/90 to-ivory/75" />
        </div>

        {/* Dual Counter-Rotating Sacred Pulli Kolam Mandalas */}
        <div className="pointer-events-none absolute -top-28 -right-28 w-[560px] h-[560px] opacity-[0.09] text-gold-dark kolam-spin" aria-hidden="true">
          <svg viewBox="0 0 200 200" fill="none" stroke="currentColor" strokeWidth="0.9">
            <circle cx="100" cy="100" r="94" strokeDasharray="4 4" />
            <circle cx="100" cy="100" r="78" />
            <circle cx="100" cy="100" r="54" strokeDasharray="2 3" />
            <polygon points="100,10 124,76 190,100 124,124 100,190 76,124 10,100 76,76" />
            <polygon points="100,24 118,82 176,100 118,118 100,176 82,118 24,100 82,82" transform="rotate(45 100 100)" />
            <circle cx="100" cy="100" r="14" />
          </svg>
        </div>
        <div className="pointer-events-none absolute -bottom-36 -left-28 w-[420px] h-[420px] opacity-[0.06] text-burgundy kolam-counter-spin" aria-hidden="true">
          <svg viewBox="0 0 200 200" fill="none" stroke="currentColor" strokeWidth="1">
            <circle cx="100" cy="100" r="90" strokeDasharray="3 5" />
            <polygon points="100,18 122,78 182,100 122,122 100,182 78,122 18,100 78,78" />
            <circle cx="100" cy="100" r="36" />
          </svg>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-16 lg:pt-10 lg:pb-20 grid lg:grid-cols-12 gap-8 lg:gap-10 items-center relative z-10">
          {/* Left Editorial & Cultural Wisdom Column */}
          <div className="lg:col-span-6 space-y-5 hero-reveal">
            <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/95 border border-gold/60 text-burgundy text-xs font-semibold shadow-sm backdrop-blur">
              <svg width="16" height="18" viewBox="0 0 24 26" fill="none" className="shrink-0" aria-hidden="true">
                <path d="M12 1C12 1 15 4.2 15 6.3C15 7.9 13.7 9 12 9C10.3 9 9 7.9 9 6.3C9 4.2 12 1 12 1Z" fill="#F59E0B" className="diya-flame" />
                <path d="M6 12H18L15 16H9L6 12Z" fill="#B88A36" />
                <rect x="10.7" y="16" width="2.6" height="6" fill="#8A631D" />
                <path d="M7 23H17" stroke="#7A1C24" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <span>மங்களம் பொங்கும் இல்வாழ்க்கை · சுப முகூர்த்தம்</span>
            </div>

            <h1 className="font-serif-display font-bold text-4xl sm:text-5xl lg:text-[56px] leading-[1.06] text-charcoal tracking-tight">
              Where Two Families Unite in <span className="gold-gradient-text italic font-semibold">Sacred Tamil Grace.</span>
            </h1>

            {/* Interactive Sangam & Thirukkural Wisdom Switcher */}
            <div className="rounded-2xl bg-white/90 backdrop-blur-md border border-gold/50 p-4 sm:p-5 shadow-md max-w-xl">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="text-[11px] font-bold uppercase tracking-widest text-burgundy flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-gold animate-pulse" /> {activeKural.badge}
                </span>
                <div className="flex items-center gap-1.5">
                  {KURAL_LIST.map((k) => (
                    <button
                      key={k.id}
                      type="button"
                      onClick={() => setSelectedKuralId(k.id)}
                      className={`kural-tab ${activeKural.id === k.id ? "active" : "bg-ivory text-stone-600 hover:border-gold"} px-2.5 py-1 rounded-full text-[10px] font-semibold border border-gold/35 transition`}
                    >
                      {k.label}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-xs sm:text-sm font-bold text-burgundy leading-snug">{activeKural.ta}</p>
              <p className="text-[11px] sm:text-xs text-stone-600 mt-1.5 leading-relaxed">
                {activeKural.en} — <span className="font-semibold text-gold-dark">{activeKural.note}</span>
              </p>
            </div>

            <p className="text-sm sm:text-base text-stone-700 leading-relaxed max-w-xl">
              Born in Aminjikarai, Chennai, <strong className="text-charcoal font-semibold">Amirtha Yogam</strong> blends heartfelt human guidance by{" "}
              <strong className="text-burgundy font-semibold">M. Saraswathi &amp; Team</strong> with authentic 10-Porutham Jathagam matching and strict family privacy.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Link
                href="/register"
                className="zari-shimmer-btn px-5 py-3 rounded-xl text-white font-semibold text-xs sm:text-sm shadow-lg flex items-center gap-2 border border-gold/40 whitespace-nowrap"
              >
                <span>Begin Free Registration</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/profiles"
                className="px-4 py-3 rounded-xl bg-white border border-gold/45 text-charcoal font-semibold text-xs sm:text-sm hover:border-burgundy hover:bg-gold-light/40 transition flex items-center gap-2 shadow-sm whitespace-nowrap"
              >
                <Compass className="w-4 h-4 text-burgundy" />
                <span>Explore Profiles</span>
              </Link>
              <a
                href="#plans"
                className="px-4 py-3 rounded-xl bg-gold-light/95 border border-gold/55 text-gold-dark font-semibold text-xs sm:text-sm hover:bg-gold-light transition shadow-sm whitespace-nowrap"
              >
                Plans from ₹500
              </a>
            </div>

            <div className="pt-2 grid grid-cols-3 gap-3 max-w-lg">
              <div className="bg-white/95 backdrop-blur rounded-xl p-3 border border-gold/35 shadow-sm luxury-card">
                <div className="flex items-center gap-1.5 text-emerald-700 text-xs font-bold">
                  <ShieldCheck className="w-4 h-4 shrink-0" /> 100% Screened
                </div>
                <div className="text-[11px] text-stone-500 mt-0.5">Chennai desk review</div>
              </div>
              <div className="bg-white/95 backdrop-blur rounded-xl p-3 border border-gold/35 shadow-sm luxury-card">
                <div className="flex items-center gap-1.5 text-burgundy text-xs font-bold">
                  <Sparkles className="w-4 h-4 shrink-0" /> 10 Porutham
                </div>
                <div className="text-[11px] text-stone-500 mt-0.5">Jathagam &amp; Rasi ready</div>
              </div>
              <div className="bg-white/95 backdrop-blur rounded-xl p-3 border border-gold/35 shadow-sm luxury-card">
                <div className="flex items-center gap-1.5 text-gold-dark text-xs font-bold">
                  <IndianRupee className="w-4 h-4 shrink-0" /> ₹500 Basic
                </div>
                <div className="text-[11px] text-stone-500 mt-0.5">10 unique unlocks</div>
              </div>
            </div>
          </div>

          {/* Right Creative Multi-Layered Tamil Heritage Showcase */}
          <div className="lg:col-span-6 relative flex justify-center lg:px-8">
            <div className="relative w-full max-w-md">
              <div className="absolute -inset-3 arch-frame border-2 border-gold/55 pointer-events-none" />
              <div className="absolute -inset-6 arch-frame border border-gold/25 pointer-events-none hidden sm:block" />

              <div className="hidden sm:flex absolute -top-7 left-1/2 -translate-x-1/2 z-30 w-12 h-12 rounded-full bg-white border-2 border-gold shadow-md items-center justify-center text-burgundy">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <path d="M12 2L14.5 7H9.5L12 2Z" fill="#B88A36" stroke="#8A631D" />
                  <path d="M7 11C7 8.5 9.2 7 12 7C14.8 7 17 8.5 17 11C17 14 14.8 17 12 19C9.2 17 7 14 7 11Z" fill="#F9ECEE" />
                  <path d="M8 20H16" stroke="#8A631D" strokeLinecap="round" />
                </svg>
              </div>

              <div className="hidden sm:block absolute -left-8 top-12 z-20 w-32 rounded-2xl overflow-hidden border-2 border-white shadow-xl bg-white float-reverse">
                <img src={`${imageBasePath}/images/heritage-3.jpg`} alt="Kanjeevaram Silk and Mallipoo Jasmine" className="w-full h-24 object-cover" />
                <div className="p-2 text-center bg-gradient-to-r from-gold-light/80 to-white">
                  <div className="text-[10px] font-bold text-burgundy">காஞ்சிப் பட்டு &amp; மல்லி</div>
                  <div className="text-[9px] text-stone-500">Kanjeevaram Heritage</div>
                </div>
              </div>

              <div className="hidden sm:block absolute -right-8 top-28 z-20 w-32 rounded-2xl overflow-hidden border-2 border-white shadow-xl bg-white float-slow">
                <img src={`${imageBasePath}/images/heritage-4.jpg`} alt="Brass Kuthuvilakku and Lotus Uruli" className="w-full h-24 object-cover" />
                <div className="p-2 text-center bg-gradient-to-r from-white to-gold-light/80">
                  <div className="text-[10px] font-bold text-burgundy">குத்துவிளக்கு &amp; தாமரை</div>
                  <div className="text-[9px] text-stone-500">Auspicious Blessings</div>
                </div>
              </div>

              <div className="relative arch-frame overflow-hidden shadow-2xl border-4 border-white bg-burgundy-dark">
                <img src={`${imageBasePath}/images/heritage-5.jpg`} alt="Amirtha Yogam South Indian Matrimony" className="w-full h-[420px] sm:h-[440px] object-cover arch-breathe" />
                <div className="absolute inset-0 bg-gradient-to-t from-charcoal/80 via-transparent to-transparent pointer-events-none" />

                <div className="hidden sm:flex absolute top-8 left-1/2 -translate-x-1/2 whitespace-nowrap items-center gap-2 px-4 py-1.5 rounded-full bg-charcoal/80 backdrop-blur-md text-white text-xs border border-gold/55 shadow-lg">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>திருமணப் பொருத்தம் · Jathagam</span>
                </div>

                <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-md rounded-2xl p-4 border border-gold/55 shadow-xl flex items-center justify-between gap-4 float-slow">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-burgundy text-amber-200 flex items-center justify-center shrink-0 border border-gold/40 shadow-sm relative">
                      <Crown className="w-5 h-5" />
                      <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white animate-pulse" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-burgundy uppercase tracking-wider">Aminjikarai Heritage Desk</div>
                      <div className="text-xs text-stone-600 mt-0.5">Personal guidance by M. Saraswathi &amp; Team</div>
                    </div>
                  </div>
                  <Link href="/register" className="shrink-0 px-3.5 py-2 rounded-xl bg-burgundy text-white text-xs font-semibold hover:bg-burgundy-dark transition shadow-sm">
                    Create Profile
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. ELEVATED KALYANA SEARCH DOCK */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 -mt-11 relative z-20">
        <form onSubmit={handleSearchSubmit} className="bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border-2 border-gold/50 p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 items-end">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-burgundy mb-1.5">Looking For · வரன்</label>
            <select value={searchGender} onChange={(e) => setSearchGender(e.target.value)} className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm bg-ivory/60 focus:border-burgundy focus:outline-none">
              <option value="All">Bride &amp; Groom</option>
              <option value="Bride">Bride (மணமகள்)</option>
              <option value="Groom">Groom (மணமகன்)</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-burgundy mb-1.5">Location · ஊர்</label>
            <select value={searchLocation} onChange={(e) => setSearchLocation(e.target.value)} className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm bg-ivory/60 focus:border-burgundy focus:outline-none">
              <option value="All">All Locations</option>
              <option value="Chennai">Chennai (சென்னை)</option>
              <option value="Coimbatore">Coimbatore (கோவை)</option>
              <option value="Madurai">Madurai (மதுரை)</option>
              <option value="Trichy">Trichy (திருச்சி)</option>
              <option value="Salem">Salem (சேலம்)</option>
              <option value="Bengaluru">Bengaluru</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-burgundy mb-1.5">Mother Tongue · மொழி</label>
            <select value={searchTongue} onChange={(e) => setSearchTongue(e.target.value)} className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm bg-ivory/60 focus:border-burgundy focus:outline-none">
              <option value="All">All Languages</option>
              <option value="Tamil">Tamil (தமிழ்)</option>
              <option value="Telugu">Telugu</option>
              <option value="Malayalam">Malayalam</option>
              <option value="Kannada">Kannada</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-burgundy mb-1.5">Profile ID / Keyword</label>
            <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="e.g. AY-1041 or Doctor" className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm bg-ivory/60 focus:border-burgundy focus:outline-none" />
          </div>
          <button type="submit" className="h-11 px-5 rounded-xl zari-shimmer-btn text-white font-semibold text-sm flex items-center justify-center gap-2 border border-gold/40">
            <Search className="w-4 h-4" /> Find Your Partner
          </button>
        </form>
      </section>

      {/* 3. ROYAL KANJEEVARAM ZARI MARQUEE RIBBON */}
      <div className="mt-12 zari-ribbon text-white py-3.5 overflow-hidden shadow-md">
        <div className="marquee-track text-xs sm:text-sm font-medium tracking-wide">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-8 px-4" aria-hidden={dup === 1}>
              <span className="flex items-center gap-2.5"><span className="text-amber-300 text-xs">&#9670;</span> திருக்குறள் நெறிப்படி நம்பிக்கையான சேவை</span>
              <span className="flex items-center gap-2.5"><span className="text-amber-300 text-xs">&#9670;</span> பத்து பொருத்தம் &amp; ஜாதகம் (10 Porutham &amp; Jathagam)</span>
              <span className="flex items-center gap-2.5"><span className="text-amber-300 text-xs">&#9670;</span> Privacy-First Contact Shield</span>
              <span className="flex items-center gap-2.5"><span className="text-amber-300 text-xs">&#9670;</span> Amirtha Basic ₹500 · 10 Unique Profiles</span>
              <span className="flex items-center gap-2.5"><span className="text-amber-300 text-xs">&#9670;</span> Aminjikarai, Chennai · 9176 400 700</span>
            </div>
          ))}
        </div>
      </div>

      {/* 4. KALYANA VAIBHOGAM — INTERACTIVE TAMIL WEDDING TRADITIONS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="inline-flex items-center gap-2 text-xs font-bold text-burgundy uppercase tracking-widest">
            <span className="w-5 h-px bg-gold" /> கல்யாண வைபோகம் · Sacred Tamil Roots <span className="w-5 h-px bg-gold" />
          </span>
          <h2 className="font-serif-display font-bold text-3xl sm:text-4xl text-charcoal mt-1.5">Celebrating Every Sacred Tamil Tradition</h2>
          <p className="text-sm text-stone-600 mt-2">Tap any ritual below to see how our timeless wedding heritage shapes thoughtful family matchmaking today.</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
          {RITUAL_LIST.map((r) => {
            const isAct = activeRitual.id === r.id;
            const IconComp = r.Icon;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedRitualId(r.id)}
                className={`ritual-pill ${isAct ? "active" : "bg-white text-charcoal hover:border-gold"} rounded-2xl p-4 border border-gold/35 text-left flex flex-col justify-between min-h-[104px] shadow-sm`}
              >
                <div className="flex items-center justify-between gap-2">
                  <IconComp className={`w-5 h-5 ${isAct ? "text-amber-300" : "text-burgundy"}`} />
                  <span className={`text-[10px] font-mono ${isAct ? "text-amber-200" : "text-stone-400"}`}>★</span>
                </div>
                <div className="mt-3">
                  <div className="text-xs font-bold leading-snug">{r.ta}</div>
                  <div className={`text-[11px] ${isAct ? "text-amber-100/90" : "text-stone-500"} mt-0.5`}>{r.en}</div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="zari-card rounded-3xl p-6 sm:p-8 grid lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-2.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-burgundy-light text-burgundy text-xs font-bold border border-burgundy/20">
              <span>{activeRitual.ta}</span> · <span>{activeRitual.subtitle}</span>
            </div>
            <h3 className="font-serif-display font-bold text-2xl sm:text-3xl text-charcoal">{activeRitual.en}</h3>
            <p className="text-sm text-stone-700 leading-relaxed">{activeRitual.desc}</p>
          </div>
          <div className="lg:col-span-4 bg-white/90 rounded-2xl p-5 border border-gold/45 shadow-sm space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-gold-dark flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5 text-burgundy" /> The Amirtha Yogam Touch
            </div>
            <p className="text-xs text-stone-600 leading-relaxed">{activeRitual.promise}</p>
            <Link href="/register" className="block text-center w-full py-2.5 rounded-xl bg-burgundy text-white text-xs font-semibold hover:bg-burgundy-dark transition">
              Begin Your Family Journey &rarr;
            </Link>
          </div>
        </div>
      </section>

      {/* 5. INTERACTIVE SOUTH INDIAN RASI CHAKRA & 10-PORUTHAM EXPLORER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-16">
        <div className="zari-card rounded-3xl p-6 sm:p-10 kolam-dots">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-6">
              <div className="bg-ivory/95 rounded-2xl p-4 sm:p-5 border-2 border-gold/55 shadow-lg">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-burgundy">தென்னிந்திய ராசி கட்டம் · Interactive</span>
                  <span className="text-[11px] text-stone-500">Tap any Rasi house</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                  {renderRasiCell("Meenam")}
                  {renderRasiCell("Mesham")}
                  {renderRasiCell("Rishabam")}
                  {renderRasiCell("Mithunam")}

                  {renderRasiCell("Kumbam")}
                  <div className="col-span-2 row-span-2 rounded-xl bg-gradient-to-br from-burgundy-dark via-burgundy to-[#4E0F15] text-white p-3 sm:p-4 border border-gold/65 flex flex-col items-center justify-center text-center shadow-inner">
                    <span className="text-[10px] uppercase tracking-widest text-amber-300 font-semibold">ராசி சக்கரம்</span>
                    <div className="font-serif-display font-bold text-lg sm:text-xl text-white mt-1">{activeRasi.ta}</div>
                    <div className="text-xs text-amber-200 font-semibold">{activeRasi.en} · {activeRasi.element}</div>
                    <div className="mt-2 pt-2 border-t border-white/15 w-full text-[10px] text-white/90">
                      <div><strong>அதிபதி:</strong> {activeRasi.lord}</div>
                      <div className="mt-0.5 text-amber-100/90">{activeRasi.stars}</div>
                    </div>
                  </div>
                  {renderRasiCell("Kadagam")}

                  {renderRasiCell("Makaram")}
                  {renderRasiCell("Simmam")}

                  {renderRasiCell("Dhanusu")}
                  {renderRasiCell("Viruchigam")}
                  {renderRasiCell("Thulam")}
                  {renderRasiCell("Kanni")}
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-5">
              <div>
                <span className="inline-flex items-center gap-2 text-xs font-bold text-burgundy uppercase tracking-widest">
                  <span className="w-5 h-px bg-gold" /> திருமணப் பொருத்தம் · Live Porutham Explorer
                </span>
                <h2 className="font-serif-display font-bold text-3xl sm:text-4xl text-charcoal mt-1.5 leading-tight">
                  Honoring <span className="text-burgundy">பத்து பொருத்தம்</span> &amp; Family Heritage
                </h2>
                <p className="text-sm text-stone-600 mt-2 leading-relaxed">
                  Select Bride &amp; Groom Rasi below to preview traditional Tamil Porutham harmony, or add your complete Jathagam in our 8-step wizard.
                </p>
              </div>

              <div className="bg-white/95 rounded-2xl p-5 border border-gold/50 shadow-md space-y-4">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-burgundy uppercase tracking-wider mb-1">மணமகள் ராசி · Bride Rasi</label>
                    <select value={brideRasi} onChange={(e) => setBrideRasi(e.target.value)} className="w-full h-10 px-3 rounded-xl border border-stone-300 text-xs font-semibold bg-ivory focus:border-burgundy focus:outline-none">
                      {RASI_LIST.map((r) => (
                        <option key={r.id} value={r.id}>{r.ta} ({r.en})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-burgundy uppercase tracking-wider mb-1">மணமகன் ராசி · Groom Rasi</label>
                    <select value={groomRasi} onChange={(e) => setGroomRasi(e.target.value)} className="w-full h-10 px-3 rounded-xl border border-stone-300 text-xs font-semibold bg-ivory focus:border-burgundy focus:outline-none">
                      {RASI_LIST.map((r) => (
                        <option key={r.id} value={r.id}>{r.ta} ({r.en})</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-4 pt-1">
                  <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
                    <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                      <circle cx="40" cy="40" r="34" fill="none" stroke="#FAF4E8" strokeWidth="7" />
                      <circle
                        cx="40"
                        cy="40"
                        r="34"
                        fill="none"
                        stroke="#7A1C24"
                        strokeWidth="7"
                        strokeLinecap="round"
                        strokeDasharray="213.6"
                        strokeDashoffset={(213.6 * (1 - poruthamScore / 10)).toFixed(1)}
                        style={{ transition: "stroke-dashoffset 0.6s ease" }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="font-serif-display font-bold text-lg text-burgundy leading-none">{poruthamCount}/10</span>
                      <span className="text-[9px] text-stone-500 font-semibold">Porutham</span>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${poruthamVerdict.color}`}>
                      {poruthamVerdict.label}
                    </span>
                    <p className="text-xs text-stone-600 leading-relaxed">{poruthamVerdict.note}</p>
                  </div>
                </div>
              </div>

              <div className="pt-1 flex flex-wrap items-center gap-3">
                <Link href="/register" className="zari-shimmer-btn px-6 py-3 rounded-xl text-white text-xs sm:text-sm font-semibold flex items-center gap-2 border border-gold/30">
                  <span>Add Your Rasi &amp; Jathagam</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link href="/profiles" className="px-5 py-3 rounded-xl bg-white border border-gold/50 text-burgundy text-xs sm:text-sm font-semibold hover:bg-gold-light/50 transition">
                  Browse Verified Profiles
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. CHENNAI HERITAGE VISUAL STORY & LUXURY BENTO */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-16">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-burgundy uppercase tracking-widest">
              <span className="w-5 h-px bg-gold" /> பாரம்பரியமும் நம்பிக்கையும் · The Amirtha Signature
            </span>
            <h2 className="font-serif-display font-bold text-3xl sm:text-4xl text-charcoal mt-1.5">Crafted with Heart for Tamil Families</h2>
            <p className="text-sm text-stone-600 mt-1.5 max-w-xl">Rooted in Chennai hospitality—combining personal human verification, Tamil cultural depth, and uncompromising privacy.</p>
          </div>
          <Link href="/register" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-burgundy-light text-burgundy text-sm font-semibold hover:bg-burgundy hover:text-white transition">
            <span>Create Your Profile</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-7 bento-card luxury-card rounded-3xl relative overflow-hidden border-2 border-gold/55 shadow-xl min-h-[320px] flex flex-col justify-end text-white">
            <img src={`${imageBasePath}/images/heritage-2.jpg`} alt="Traditional Chettinad Courtyard Mandapam" className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-charcoal/95 via-burgundy-dark/65 to-transparent" />
            <div className="relative p-7 sm:p-9 space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur border border-gold/50 text-amber-200 text-xs font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" /> மனித நேயத்துடன் நேரடி சரிபார்ப்பு
              </div>
              <h3 className="font-serif-display font-bold text-2xl sm:text-3xl leading-snug">
                Every Profile Reviewed Personally by Our Chennai Team
              </h3>
              <p className="text-xs sm:text-sm text-white/90 leading-relaxed max-w-lg">
                Every registration starts as <span className="text-amber-200 font-semibold">Pending Approval</span> until screened by M. Saraswathi&apos;s Aminjikarai desk—ensuring genuine families and respectful introductions.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <Link href="/register" className="px-5 py-2.5 rounded-xl bg-gold text-charcoal font-bold text-xs sm:text-sm hover:bg-amber-300 transition shadow-md">
                  Register Free Today
                </Link>
                <span className="text-xs text-amber-100 flex items-center gap-1.5 font-medium">
                  <PhoneCall className="w-3.5 h-3.5 text-amber-300" /> Concierge: 9176 400 700
                </span>
              </div>
            </div>
          </div>

          <div className="md:col-span-5 bento-card luxury-card rounded-3xl bg-white border border-gold/45 shadow-md overflow-hidden flex flex-col">
            <div className="grid grid-cols-2 h-44 gap-1 bg-gold/20">
              <img src={`${imageBasePath}/images/heritage-3.jpg`} alt="Kanjeevaram Silk and Jasmine" className="w-full h-full object-cover" />
              <img src={`${imageBasePath}/images/heritage-4.jpg`} alt="Kuthuvilakku Brass Lamp" className="w-full h-full object-cover" />
            </div>
            <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-bold text-gold-dark uppercase tracking-widest">வேத ஜோதிடம் · Vedic Precision</span>
                <h3 className="font-serif-display font-bold text-2xl text-charcoal mt-1">Tamil Horoscope &amp; Jathagam</h3>
                <p className="text-xs sm:text-sm text-stone-600 mt-2 leading-relaxed">
                  Dedicated fields for <strong className="text-charcoal">Rasi, Nakshatra, Lagnam, Gothram</strong>, exact birth time, and secure Jathagam PDF uploads.
                </p>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-ivory border border-gold/35 text-[11px] font-medium text-stone-700">Rasi &amp; Navamsam</span>
                <span className="px-2.5 py-1 rounded-lg bg-ivory border border-gold/35 text-[11px] font-medium text-stone-700">Nakshatra Padam</span>
                <span className="px-2.5 py-1 rounded-lg bg-ivory border border-gold/35 text-[11px] font-medium text-stone-700">Jathagam PDF</span>
              </div>
            </div>
          </div>

          <div className="md:col-span-4 bento-card luxury-card rounded-3xl bg-white p-7 border border-stone-200 shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center mb-4">
              <Lock className="w-6 h-6" />
            </div>
            <h3 className="font-serif-display font-bold text-xl text-charcoal">Privacy-First Contact Shield</h3>
            <p className="text-xs sm:text-sm text-stone-600 mt-2 leading-relaxed">
              Phone numbers, emails, and family contacts stay hidden by default. Profiles are blocked from search engine indexing.
            </p>
          </div>

          <div className="md:col-span-4 bento-card luxury-card rounded-3xl bg-ivory heritage-pattern p-7 border border-gold/45 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-2xl bg-gold-light text-gold-dark border border-gold/40 flex items-center justify-center">
                <IndianRupee className="w-6 h-6" />
              </div>
              <span className="px-2.5 py-1 rounded-full bg-burgundy text-white text-[11px] font-bold">₹500 · 90 Days</span>
            </div>
            <h3 className="font-serif-display font-bold text-xl text-charcoal">Fair 10-Profile Quota</h3>
            <p className="text-xs sm:text-sm text-stone-600 mt-2 leading-relaxed">
              Amirtha Basic unlocks 10 unique full profiles. Reopening an already-unlocked profile never deducts a second view.
            </p>
          </div>

          <div className="md:col-span-4 bento-card luxury-card rounded-3xl bg-white p-7 border border-stone-200 shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-burgundy-light text-burgundy border border-burgundy/20 flex items-center justify-center mb-4">
              <HeartHandshake className="w-6 h-6" />
            </div>
            <h3 className="font-serif-display font-bold text-xl text-charcoal">Respectful Mutual Matches</h3>
            <p className="text-xs sm:text-sm text-stone-600 mt-2 leading-relaxed">
              Filter by ID, city, or profession, shortlist favorites, express interest, and message once mutually accepted.
            </p>
          </div>
        </div>
      </section>

      {/* 7. GRAND KALYANA PATRIKA DUAL SHOWCASE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-16">
        <div className="grid sm:grid-cols-2 gap-6">
          <div className="group relative rounded-3xl bg-gradient-to-br from-white to-burgundy-light/65 p-8 border-2 border-gold/45 hover:border-burgundy/60 shadow-sm luxury-card flex items-center justify-between gap-5 overflow-hidden">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-burgundy-light text-burgundy text-[11px] font-bold uppercase tracking-wider border border-burgundy/20">மணமகள் வரன் · Verified Brides</span>
              <h2 className="font-serif-display font-bold text-2xl sm:text-3xl text-charcoal mt-2.5">Explore Bride Profiles</h2>
              <p className="text-sm text-stone-600 mt-1.5 max-w-sm">Educated, family-oriented brides across Chennai, Coimbatore, Madurai, and Tamil Nadu.</p>
              <Link href="/profiles?gender=Bride" className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-burgundy text-white text-xs sm:text-sm font-semibold hover:bg-burgundy-dark transition shadow-sm">
                <span>Browse Brides</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="w-20 h-20 rounded-3xl bg-white text-burgundy border-2 border-gold/45 shadow-md flex items-center justify-center shrink-0 group-hover:scale-110 transition duration-300">
              <HeartHandshake className="w-9 h-9" />
            </div>
          </div>

          <div className="group relative rounded-3xl bg-gradient-to-br from-white to-gold-light/75 p-8 border-2 border-gold/45 hover:border-gold shadow-sm luxury-card flex items-center justify-between gap-5 overflow-hidden">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-gold-light text-gold-dark text-[11px] font-bold uppercase tracking-wider border border-gold/35">மணமகன் வரன் · Verified Grooms</span>
              <h2 className="font-serif-display font-bold text-2xl sm:text-3xl text-charcoal mt-2.5">Explore Groom Profiles</h2>
              <p className="text-sm text-stone-600 mt-1.5 max-w-sm">Well-settled professionals, engineers, doctors, and respected business families.</p>
              <Link href="/profiles?gender=Groom" className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-charcoal text-white text-xs sm:text-sm font-semibold hover:bg-burgundy transition shadow-sm">
                <span>Browse Grooms</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="w-20 h-20 rounded-3xl bg-white text-gold-dark border-2 border-gold/45 shadow-md flex items-center justify-center shrink-0 group-hover:scale-110 transition duration-300">
              <Award className="w-9 h-9" />
            </div>
          </div>
        </div>
      </section>

      {/* 8. WHY FAMILIES TRUST AMIRTHA YOGAM */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-16">
        <div className="bg-white rounded-3xl border border-gold/45 shadow-md overflow-hidden grid lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 relative min-h-[280px]">
            <img src={`${imageBasePath}/images/heritage-6.jpg`} alt="Amirtha Yogam Chennai Family Guidance" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-charcoal/75 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 text-white">
              <div className="text-[11px] font-bold uppercase tracking-widest text-amber-300">Aminjikarai · Chennai</div>
              <div className="font-serif-display font-bold text-lg mt-0.5">Trusted Family Guidance</div>
            </div>
          </div>
          <div className="lg:col-span-7 p-8 sm:p-12 space-y-6">
            <div>
              <span className="text-xs font-bold text-burgundy uppercase tracking-widest">நம்பிக்கையின் அடையாளம் · Our Promise</span>
              <h2 className="font-serif-display font-bold text-3xl sm:text-4xl text-charcoal mt-1">Why Families Trust Amirtha Yogam</h2>
            </div>
            <p className="text-stone-600 leading-relaxed text-sm sm:text-base">
              Every matrimonial journey deserves respect, discretion, and genuine human oversight. Led by{" "}
              <strong className="text-charcoal">M. Saraswathi</strong> in Aminjikarai, Chennai, our team verifies each profile before it goes live.
            </p>
            <div className="grid sm:grid-cols-2 gap-4 pt-1">
              <div className="p-4 rounded-2xl bg-ivory border border-gold/30 hover:border-gold/70 transition">
                <div className="font-semibold text-sm text-burgundy flex items-center gap-2"><CheckCircle2 className="w-4 h-4" /> 100% Admin-Moderated</div>
                <p className="text-xs text-stone-600 mt-1.5">Profiles and photos remain pending until reviewed for authenticity.</p>
              </div>
              <div className="p-4 rounded-2xl bg-ivory border border-gold/30 hover:border-gold/70 transition">
                <div className="font-semibold text-sm text-burgundy flex items-center gap-2"><Sparkles className="w-4 h-4" /> Tamil Horoscope Ready</div>
                <p className="text-xs text-stone-600 mt-1.5">Optional Rasi, Nakshatra, Lagnam, Gothram, and Jathagam uploads.</p>
              </div>
              <div className="p-4 rounded-2xl bg-ivory border border-gold/30 hover:border-gold/70 transition">
                <div className="font-semibold text-sm text-burgundy flex items-center gap-2"><Shield className="w-4 h-4" /> Strict Contact Privacy</div>
                <p className="text-xs text-stone-600 mt-1.5">Phone numbers and emails are hidden until unlocked by an active plan.</p>
              </div>
              <div className="p-4 rounded-2xl bg-ivory border border-gold/30 hover:border-gold/70 transition">
                <div className="font-semibold text-sm text-burgundy flex items-center gap-2"><PhoneCall className="w-4 h-4" /> Direct Chennai Support</div>
                <p className="text-xs text-stone-600 mt-1.5">Reach us directly at 9176 400 700 or visit our Aminjikarai office.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {statusMsg && (
        <div className="max-w-5xl mx-auto px-4 pt-10">
          <div className="p-4 rounded-xl bg-gold-light border border-gold/40 text-sm font-medium text-charcoal">
            {statusMsg}
          </div>
        </div>
      )}

      {/* 9. MEMBERSHIP PLANS */}
      <section id="plans" className="max-w-7xl mx-auto px-4 sm:px-6 pt-16 space-y-8">
        <div className="text-center space-y-2">
          <span className="text-xs font-bold text-burgundy uppercase tracking-widest">Transparent Pricing · No Hidden Fees</span>
          <h2 className="font-serif-display text-3xl sm:text-4xl font-bold text-charcoal">Simple, Honest Membership Plans</h2>
          <p className="text-stone-600 text-sm">
            Start free, create your profile, and choose a package when you are ready to unlock full profile details.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {plans.map((plan) => {
            const isPopular = plan.price_inr === 500 || plan.name.toLowerCase().includes("basic");
            const badge =
              plan.price_inr === 0
                ? "Starter"
                : isPopular
                  ? "Most Popular"
                  : plan.price_inr <= 1500
                    ? "Best Value"
                    : "Concierge";
            const features =
              plan.price_inr === 0
                ? [
                    "Create full matrimonial profile",
                    "Browse approved profile previews",
                    "Shortlist favorite matches",
                    "Receive admin verification",
                  ]
                : isPopular
                  ? [
                      `Unlock up to ${plan.profile_view_limit} unique full profiles`,
                      "View family, education & horoscope details",
                      "Express interest & manage shortlist",
                      "Full member dashboard access",
                    ]
                  : plan.price_inr <= 1500
                    ? [
                        `Unlock up to ${plan.profile_view_limit} unique full profiles`,
                        "Priority profile verification badge",
                        "Direct mutual-match messaging",
                        "Horoscope PDF download",
                      ]
                    : [
                        `Unlock up to ${plan.profile_view_limit} unique full profiles`,
                        "Dedicated Chennai relationship assistance",
                        "Featured placement on homepage",
                        "Extended 1-year validity",
                      ];
            return (
              <div
                key={plan.id}
                className={`bg-white rounded-2xl p-6 border ${isPopular ? "border-burgundy ring-2 ring-burgundy/15" : "border-stone-200"} flex flex-col luxury-card`}
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${isPopular ? "bg-burgundy-light text-burgundy" : "bg-stone-100 text-stone-700"}`}>
                    {badge}
                  </span>
                </div>
                <h3 className="font-serif-display font-bold text-xl text-charcoal">{plan.name}</h3>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="font-serif-display font-bold text-3xl text-burgundy">
                    ₹{plan.price_inr.toLocaleString("en-IN")}
                  </span>
                  <span className="text-xs text-stone-500">/ {plan.validity_days} days</span>
                </div>
                <p className="text-xs font-medium text-stone-600 mt-1">
                  {plan.profile_view_limit === 0
                    ? "Profile previews only"
                    : `${plan.profile_view_limit} unique full profile views`}
                </p>
                <ul className="mt-5 space-y-2.5 text-xs text-stone-600 flex-1">
                  {features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => handleBuyPlan(plan)}
                  className={`mt-6 w-full py-2.5 rounded-xl text-sm font-semibold transition ${
                    isPopular
                      ? "bg-burgundy text-white hover:bg-burgundy-dark"
                      : "border border-burgundy/30 text-burgundy hover:bg-burgundy-light"
                  }`}
                >
                  {plan.price_inr === 0 ? "Register Free" : `Select ₹${plan.price_inr} Plan`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 10. ENQUIRY FORM */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 pt-16">
        <div className="zari-card rounded-3xl p-6 sm:p-8 space-y-4">
          <h2 className="font-serif-display text-2xl font-bold text-burgundy">Have a Question? Send an Enquiry</h2>
          <form onSubmit={handleEnquiry} className="grid sm:grid-cols-2 gap-4">
            <input
              required
              placeholder="Your Name"
              value={enquiry.name}
              onChange={(e) => setEnquiry({ ...enquiry, name: e.target.value })}
              className="h-11 px-3 rounded-xl border border-stone-300 bg-white text-sm"
            />
            <input
              required
              placeholder="Mobile Number"
              value={enquiry.phone}
              onChange={(e) => setEnquiry({ ...enquiry, phone: e.target.value })}
              className="h-11 px-3 rounded-xl border border-stone-300 bg-white text-sm"
            />
            <input
              placeholder="Subject"
              value={enquiry.subject}
              onChange={(e) => setEnquiry({ ...enquiry, subject: e.target.value })}
              className="sm:col-span-2 h-11 px-3 rounded-xl border border-stone-300 bg-white text-sm"
            />
            <textarea
              required
              rows={3}
              placeholder="How can our Chennai matchmaking team help you?"
              value={enquiry.message}
              onChange={(e) => setEnquiry({ ...enquiry, message: e.target.value })}
              className="sm:col-span-2 p-3 rounded-xl border border-stone-300 bg-white text-sm"
            />
            <button
              type="submit"
              className="sm:col-span-2 py-3 rounded-xl zari-shimmer-btn text-white font-semibold text-sm border border-gold/40"
            >
              Submit Enquiry
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}