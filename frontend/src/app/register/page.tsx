
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AmirthaLanding from "@/components/AmirthaLanding";
import {
  createOrUpdateProfile,
  uploadProfilePhotos,
  loginUser,
  registerUser,
  getAccessToken,
  getMe,
  clearTokens,
  socialLogin,
} from "@/lib/api";

type Tab = "landing" | "register" | "login" | "wizard";

type GoogleTokenResponse = {
  access_token?: string;
  error?: string;
  error_description?: string;
};

type GoogleTokenClient = {
  requestAccessToken: (options?: { prompt?: string }) => void;
};

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (options: {
            client_id: string;
            scope: string;
            callback: (response: GoogleTokenResponse) => void;
          }) => GoogleTokenClient;
        };
      };
    };
  }
}

export default function RegisterPage() {
  const router = useRouter();

  const [tab, setTab] = useState<Tab>("landing");
  const [authChecking, setAuthChecking] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    let active = true;

    async function checkAuthentication() {
      const requestedTab = new URLSearchParams(
        window.location.search
      ).get("tab");

      const token = getAccessToken();

      if (!token) {
        if (active) setAuthChecking(false);
        return;
      }

      try {
        await getMe();

        if (!active) return;

        setIsAuthenticated(true);

        // Permit an authenticated user to deliberately open the Profile Wizard.
        if (requestedTab === "wizard") {
          setTab("wizard");
        }
      } catch {
        // An invalid or expired session should not block registration/login.
        clearTokens();
        if (active) setIsAuthenticated(false);
      } finally {
        if (active) setAuthChecking(false);
      }
    }

    checkAuthentication();

    return () => {
      active = false;
    };
  }, []);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleReady, setGoogleReady] = useState(false);
  const [selectedPhotos, setSelectedPhotos] = useState<File[]>([]);
  const [registrationSuccess, setRegistrationSuccess] = useState(false);

  useEffect(() => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

    if (!clientId) {
      setMsg("Google sign-in is not configured. Please use email and password.");
      return;
    }

    if (window.google?.accounts?.oauth2) {
      setGoogleReady(true);
      return;
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );

    const script = existingScript ?? document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;

    const handleLoad = () => setGoogleReady(true);
    const handleError = () =>
      setMsg("Google sign-in could not load. Please try email and password.");

    script.addEventListener("load", handleLoad);
    script.addEventListener("error", handleError);

    if (!existingScript) document.head.appendChild(script);
    else if (window.google?.accounts?.oauth2) setGoogleReady(true);

    return () => {
      script.removeEventListener("load", handleLoad);
      script.removeEventListener("error", handleError);
    };
  }, []);

  async function handleGoogleLogin() {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    const tokenClientFactory = window.google?.accounts?.oauth2?.initTokenClient;

    if (!clientId || !tokenClientFactory) {
      setMsg("Google sign-in is not ready. Please refresh or use email and password.");
      return;
    }

    if (loading) return;

    setLoading(true);
    setMsg("");

    try {
      const accessToken = await new Promise<string>((resolve, reject) => {
        const tokenClient = tokenClientFactory({
          client_id: clientId,
          scope: "openid email profile",
          callback: (response) => {
            if (response.error || !response.access_token) {
              reject(new Error(response.error_description || response.error || "Google sign-in was cancelled."));
              return;
            }
            resolve(response.access_token);
          },
        });

        tokenClient.requestAccessToken({ prompt: "select_account" });
      });

      await socialLogin("google", accessToken);
      setIsAuthenticated(true);
      setTab("wizard");
    } catch (err) {
      setMsg(
        err instanceof Error
          ? err.message
          : "Google sign-in failed. Please try again or use email and password."
      );
    } finally {
      setLoading(false);
    }
  }

  const [authForm, setAuthForm] = useState({
    full_name: "",
    email: "",
    mobile_number: "",
    password: "",
    gender: "Bride",
    marital_status: "Never Married",
    profile_created_by: "Self",
  });

  const [step, setStep] = useState(1);

  const [wizard, setWizard] = useState({
    full_name: "",
    gender: "Bride",
    age: 18,
    date_of_birth: "",
    height_cm: 163,
    marital_status: "Never Married",
    mother_tongue: "Tamil",
    religion: "Hindu",
    community: "",
    sub_community: "",
    caste: "",
    address: "",
    father_name: "",
    mother_name: "",
    education: "",
    college: "",
    occupation: "",
    income: "₹10–15 LPA",
    work_location: "Chennai",
    father_occ: "",
    mother_occ: "",
    family_type: "Nuclear",
    family_values: "Traditional",
    native_place: "",
    birth_time: "",
    birth_place: "",
    rasi: "",
    nakshatra: "",
    lagnam: "",
    gothram: "",
    pref_location: "Chennai / Tamil Nadu",
    pref_expectations: "",
  });

  async function handleRegister(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setMsg("");
    setRegistrationSuccess(false);

    try {
      await registerUser({
        ...authForm,
        email: authForm.email.trim().toLowerCase(),
        full_name: authForm.full_name.trim(),
        mobile_number: authForm.mobile_number.trim(),
      });

      setRegistrationSuccess(true);
      setMsg("Registered successfully!");
    } catch (err) {
      setMsg(
        err instanceof Error
          ? err.message
          : "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setMsg("");

    try {
      await loginUser(
        authForm.email.trim().toLowerCase(),
        authForm.password
      );

      setTab("wizard");
    } catch (err) {
      setMsg(
        err instanceof Error
          ? err.message
          : "Invalid email or password."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmitProfile() {
    if (step !== 5) {
      setMsg("Please complete all five steps before creating your account.");
      return;
    }
    if (loading) return;

    setLoading(true);
    setMsg("");

    try {
      if (!wizard.date_of_birth) throw new Error("Please enter the date of birth.");
      const dob = new Date(`${wizard.date_of_birth}T00:00:00`);
      if (Number.isNaN(dob.getTime())) throw new Error("Please enter a valid date of birth.");
      const today = new Date();
      let calculatedAge = today.getFullYear() - dob.getFullYear();
      const monthDiff = today.getMonth() - dob.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) calculatedAge--;
      if (calculatedAge < 18 || calculatedAge > 100) throw new Error("The profile must be at least 18 years old.");
      if (!wizard.birth_time) throw new Error("Please enter the exact birth time to calculate Rasi and Nakshatram.");
      if (!wizard.birth_place.trim()) throw new Error("Please enter the birthplace to calculate Rasi and Nakshatram.");
      if (!wizard.community) throw new Error("Please select a community.");
      if (!authForm.full_name.trim()) throw new Error("Please enter the account holder's full name.");
      if (!authForm.email.trim()) throw new Error("Please enter an email address.");
      if (!/^.{8,}$/.test(authForm.password)) throw new Error("Password must contain at least 8 characters.");
      if (!authForm.mobile_number.trim()) throw new Error("Please enter a mobile number.");
      if (selectedPhotos.length < 1) throw new Error("Please upload at least one profile photo.");
      if (selectedPhotos.length > 5) throw new Error("You can upload a maximum of 5 photos.");
      const invalidPhoto = selectedPhotos.find(file => !["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024);
      if (invalidPhoto) throw new Error(`${invalidPhoto.name}: use JPG, PNG or WEBP up to 5 MB.`);

      // Account creation is deliberately the final registration step.
      await registerUser({
        full_name: authForm.full_name.trim(),
        email: authForm.email.trim().toLowerCase(),
        mobile_number: authForm.mobile_number.trim(),
        password: authForm.password,
        gender: wizard.gender,
        marital_status: wizard.marital_status,
        profile_created_by: authForm.profile_created_by,
      });

      // Registration endpoint does not issue tokens, so sign in after account creation.
      await loginUser(authForm.email.trim().toLowerCase(), authForm.password);

      const profilePayload = {
        ...wizard,
        display_name: wizard.full_name.trim(),
        age: calculatedAge,
        date_of_birth: wizard.date_of_birth,
        gender: wizard.gender,
        marital_status: wizard.marital_status,
        community: [wizard.community, wizard.sub_community].filter(Boolean).join(" - "),
        sub_community: wizard.sub_community,
        caste: wizard.caste,
        father_name: wizard.father_name,
        mother_name: wizard.mother_name,
        address: wizard.address,
        location: wizard.address,
        preferred_location: wizard.pref_location,
        expectations: wizard.pref_expectations,
      };

      const res = await createOrUpdateProfile(profilePayload);
      await uploadProfilePhotos(selectedPhotos);
      setMsg(`Profile ${res.profile_code} created successfully. Photos are awaiting admin approval.`);
      router.push("/dashboard");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Could not complete registration. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function goToNextStep() {
    if (loading || step >= 5) return;

    setStep((current) => Math.min(5, current + 1));
    setMsg("");
  }

  function goToPreviousStep() {
    if (loading || step <= 1) return;

    setStep((current) => Math.max(1, current - 1));
    setMsg("");
  }

  const inputClass =
    "w-full h-12 rounded-xl border border-[#ead9c5] bg-white px-4 text-sm text-[#342326] placeholder:text-[#9b8580] outline-none transition duration-300 focus:border-[#8b1e2d] focus:ring-2 focus:ring-[#8b1e2d]/10";

  const selectClass =
    "w-full h-12 rounded-xl border border-[#ead9c5] bg-white px-4 text-sm text-[#342326] outline-none transition focus:border-[#8b1e2d]";

  const textareaClass =
    "w-full rounded-xl border border-[#ead9c5] bg-white p-4 text-sm text-[#342326] placeholder:text-[#9b8580] outline-none transition focus:border-[#8b1e2d] focus:ring-2 focus:ring-[#8b1e2d]/10";

  const labelClass =
    "mb-2 block text-xs font-semibold uppercase tracking-wider text-[#8b1e2d]";

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#faf7f2]">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[#ead9c5] border-t-[#8b1e2d]" />
          <p className="text-sm font-medium text-[#8b1e2d]">
            Checking your account...
          </p>
        </div>
      </div>
    );
  }

  if (isAuthenticated && tab !== "wizard") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#faf7f2] px-4 py-10">
        <div className="w-full max-w-md rounded-3xl border border-[#ead9c5] bg-white p-8 text-center shadow-xl">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#f8edf0] text-3xl text-[#8b1e2d]">
            ✓
          </div>

          <h1 className="font-serif text-2xl font-bold text-[#302326]">
            You&apos;re already signed in!
          </h1>

          <p className="mt-3 text-sm leading-6 text-[#655454]">
            You are currently logged into your account. You are already signed in. Continue to your account.
          </p>

          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className="mt-7 w-full rounded-xl bg-[#8b1e2d] py-3 font-semibold text-white transition hover:bg-[#741725]"
          >
            Go to Dashboard
          </button>

          <button
            type="button"
            onClick={() => {
              clearTokens();
              setIsAuthenticated(false);
              setTab("register");
              setMsg("");
              router.replace("/register");
            }}
            className="mt-3 w-full rounded-xl border border-[#8b1e2d] py-3 font-semibold text-[#8b1e2d] transition hover:bg-[#8b1e2d] hover:text-white"
          >
            Sign Out
          </button>
        </div>
      </main>
    );
  }

  if (tab === "landing" && !isAuthenticated) {
    return <AmirthaLanding onRegister={() => { setMsg(""); setStep(1); setTab("wizard"); }} onLogin={() => { setMsg(""); setTab("login"); }} />;
  }

  return (
    <main className="register-page relative flex min-h-screen items-center justify-center overflow-hidden bg-[#faf7f2] px-4 py-8 text-[#342326] sm:px-6">
      <style>{`
        @keyframes floatOne {
          0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
          50% { transform: translate3d(30px, -45px, 0) rotate(12deg); }
        }
        @keyframes floatTwo {
          0%, 100% { transform: translate3d(0, 0, 0); }
          50% { transform: translate3d(-35px, 35px, 0); }
        }
        @keyframes goldGlow {
          0%, 100% { opacity: .25; }
          50% { opacity: .75; }
        }
        @keyframes shimmer {
          0% { background-position: -200% center; }
          100% { background-position: 200% center; }
        }
        @keyframes cardEntrance {
          from { opacity: 0; transform: translateY(25px) scale(.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes rotateSlow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes drift {
          0%, 100% { transform: translateY(0) translateX(0); }
          50% { transform: translateY(-18px) translateX(10px); }
        }
        .floating-one { animation: floatOne 13s ease-in-out infinite; }
        .floating-two { animation: floatTwo 16s ease-in-out infinite; }
        .floating-three { animation: drift 8s ease-in-out infinite; }
        .gold-glow { animation: goldGlow 5s ease-in-out infinite; }
        .slow-rotation { animation: rotateSlow 45s linear infinite; }
        .card-entrance { animation: cardEntrance .8s ease-out both; }

        .gold-text {
          background: linear-gradient(110deg,#a77b35,#f8e7b2,#d2a64f,#fff0c4,#a77b35);
          background-size: 250% auto;
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          animation: shimmer 8s linear infinite;
        }
        .luxury-card {
          background: linear-gradient(145deg,rgba(255,255,255,.11),rgba(255,255,255,.035));
          backdrop-filter: blur(25px);
          border: 1px solid rgba(226,190,119,.22);
          box-shadow: 0 30px 100px rgba(0,0,0,.35);
        }
        .gold-button {
          background: linear-gradient(110deg,#9d7132,#e8c77e,#b8893e);
          background-size: 200% auto;
          color: #26140e;
          transition: all .35s ease;
        }
        .gold-button:hover {
          background-position: right center;
          transform: translateY(-2px);
          box-shadow: 0 10px 30px rgba(218,174,91,.2);
        }
        @keyframes rangoliDrift {
          0%, 100% { transform: rotate(0deg) translateY(0); }
          50% { transform: rotate(7deg) translateY(-12px); }
        }
        .rangoli-decoration {
          position: absolute;
          pointer-events: none;
          color: #b98b4d;
          opacity: .20;
          animation: rangoliDrift 18s ease-in-out infinite;
        }
        .rangoli-decoration svg { width: 100%; height: 100%; }
        .luxury-card {
          background: rgba(255,255,255,.92) !important;
          border: 1px solid #ead9c5 !important;
          box-shadow: 0 24px 70px rgba(92,42,39,.10) !important;
          backdrop-filter: blur(18px);
        }
        .gold-text {
          background: none !important;
          color: #8b1e2d !important;
          -webkit-text-fill-color: #8b1e2d !important;
          animation: none !important;
        }
        .gold-button {
          background: linear-gradient(110deg,#741725,#a52b3a,#8b1e2d) !important;
          color: #fff !important;
          box-shadow: 0 8px 22px rgba(139,30,45,.16);
        }
        .gold-button:hover {
          background-position: right center;
          box-shadow: 0 12px 28px rgba(139,30,45,.22);
        }
        .register-page [class*="text-white"]:not(.brand-logo) { color: #514144 !important; }
        .register-page h1, .register-page h2, .register-page h3 { color: #302326 !important; }
        .register-page [class*="text-[#d9b56d]"],
        .register-page [class*="text-[#e7cc98]"],
        .register-page [class*="text-[#e9d19f]"] { color: #8b1e2d !important; }
        .register-page [class*="border-white"] { border-color: #eadfd4 !important; }
        .register-page [class*="bg-white/"] { background-color: rgba(255,255,255,.78) !important; }
        .register-page select option { color: #342326; background: #fff; }
        .register-page input[type="file"] { color: #655454; }
        .register-page input[type="file"]::file-selector-button {
          border: 0;
          border-radius: 9px;
          padding: 9px 14px;
          margin-right: 12px;
          background: #8b1e2d;
          color: white;
          font-weight: 700;
          cursor: pointer;
        }
        @media (prefers-reduced-motion: reduce) {
          .floating-one, .floating-two, .floating-three,
          .gold-glow, .slow-rotation, .card-entrance,
          .gold-text, .rangoli-decoration { animation: none !important; }
        }
      `}</style>

      {/* Tamil rangoli decorations */}
      <div className="rangoli-decoration -left-24 top-20 h-72 w-72 sm:-left-16 sm:h-96 sm:w-96" aria-hidden="true">
        <svg viewBox="0 0 240 240" fill="none">
          <g stroke="currentColor" strokeWidth="1.15">
            <circle cx="120" cy="120" r="96" />
            <circle cx="120" cy="120" r="76" />
            <circle cx="120" cy="120" r="48" />
            <circle cx="120" cy="120" r="18" />
            {Array.from({ length: 12 }).map((_, i) => (
              <ellipse key={i} cx="120" cy="48" rx="13" ry="29" transform={`rotate(${i * 30} 120 120)`} />
            ))}
            {Array.from({ length: 8 }).map((_, i) => (
              <path key={`p-${i}`} d="M120 13 L132 30 L120 42 L108 30 Z" transform={`rotate(${i * 45} 120 120)`} />
            ))}
            <path d="M120 4 L126 16 L120 28 L114 16 Z M120 212 L126 224 L120 236 L114 224 Z M4 120 L16 114 L28 120 L16 126 Z M212 120 L224 114 L236 120 L224 126 Z" />
          </g>
        </svg>
      </div>

      <div className="rangoli-decoration -bottom-24 -right-24 h-80 w-80 sm:h-[28rem] sm:w-[28rem]" aria-hidden="true" style={{ animationDelay: "-7s" }}>
        <svg viewBox="0 0 240 240" fill="none">
          <g stroke="currentColor" strokeWidth="1.1">
            <circle cx="120" cy="120" r="100" />
            <circle cx="120" cy="120" r="82" />
            <circle cx="120" cy="120" r="58" />
            <circle cx="120" cy="120" r="28" />
            {Array.from({ length: 16 }).map((_, i) => (
              <ellipse key={i} cx="120" cy="45" rx="9" ry="25" transform={`rotate(${i * 22.5} 120 120)`} />
            ))}
            {Array.from({ length: 8 }).map((_, i) => (
              <path key={`d-${i}`} d="M120 8 C145 35 145 55 120 70 C95 55 95 35 120 8Z" transform={`rotate(${i * 45} 120 120)`} />
            ))}
          </g>
        </svg>
      </div>

      {/* Background glow */}
      <div className="pointer-events-none absolute -left-48 -top-48 h-[550px] w-[550px] rounded-full bg-[#d7b77d]/20 blur-[120px] gold-glow" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-48 -right-48 h-[600px] w-[600px] rounded-full bg-[#8b1e2d]/[0.07] blur-[130px] floating-two" aria-hidden="true" />

      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[650px] w-[650px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#d4ae69]/10 slow-rotation" aria-hidden="true">
        <div className="absolute left-1/2 top-0 h-3 w-3 rounded-full bg-[#f0d49b] shadow-[0_0_30px_#e8c77e]" />
      </div>

      <div className="pointer-events-none absolute right-[12%] top-[12%] h-32 w-32 rounded-full border border-[#d4ae69]/20 floating-one" aria-hidden="true" />
      <div className="pointer-events-none absolute bottom-[12%] left-[8%] h-20 w-20 rounded-full border border-[#d4ae69]/20 floating-three" aria-hidden="true" />

      {/* Decorative particles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {Array.from({ length: 18 }).map((_, index) => (
          <span
            key={index}
            className="absolute h-1 w-1 rounded-full bg-[#e8c77e] gold-glow"
            style={{
              left: `${(index * 37) % 100}%`,
              top: `${(index * 53) % 100}%`,
              animationDelay: `${(index % 6) * 0.7}s`,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 mx-auto w-full max-w-[560px]">
        {/* Compact Amirtha Yogam authentication card header */}
        <header className="mb-0 flex items-center gap-3 rounded-t-[1.5rem] border border-[#ead9c5] border-b-0 bg-white px-6 py-5 shadow-[0_16px_45px_rgba(92,42,39,.08)]">
          <div className="brand-logo flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#8b1e2d] text-2xl font-bold text-white shadow-sm">அ</div>
          <div className="min-w-0 flex-1">
            <h1 className="font-serif text-xl font-bold leading-tight text-[#302326]">Amirtha Yogam</h1>
            <p className="mt-0.5 text-xs text-[#8b7772]">அமிர்த யோகம் மேட்ரிமோனி</p>
          </div>
          <button type="button" onClick={() => router.push("/")} aria-label="Close sign in" className="rounded-full p-2 text-[#806d69] transition hover:bg-[#f8f1e9] hover:text-[#8b1e2d]">
            <span className="text-2xl leading-none">×</span>
          </button>
        </header>

        {/* Sign In / Register Account tabs */}
        {tab !== "wizard" && (
          <div className="grid grid-cols-2 gap-1 rounded-none border-x border-[#ead9c5] bg-white px-5 py-3">
            {[{ value: "login", label: "Sign In" }, { value: "register", label: "Register Account" }].map((item) => (
              <button key={item.value} type="button" disabled={loading} onClick={() => { setTab(item.value as Tab); setMsg(""); setRegistrationSuccess(false); }} className={`rounded-xl border px-3 py-3 text-sm font-semibold transition ${tab === item.value ? "border-[#8b1e2d] bg-[#fbf3f1] text-[#8b1e2d] shadow-sm" : "border-transparent text-[#6b5b58] hover:bg-[#faf7f2] hover:text-[#8b1e2d]"}`}>
                {item.label}
              </button>
            ))}
          </div>
        )}

        {/* Status message */}
        {msg && (
          <div
            role="status"
            aria-live="polite"
            className={`mx-5 mt-4 rounded-xl border p-3 text-sm ${
              registrationSuccess
                ? "border-[#8b1e2d]/20 bg-[#8b1e2d]/[0.05] text-[#8b1e2d]"
                : "border-[#d9b56d]/30 bg-[#d9b56d]/10 text-[#6b4a20]"
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="text-xl">{registrationSuccess ? "✓" : "✦"}</span>
              <span>{msg}</span>
            </div>
          </div>
        )}

        {/* Registration */}
        {tab === "register" && (
          <section className="luxury-card card-entrance rounded-b-[1.5rem] border-t-0 p-6 sm:p-8">
            <div className="mb-8">
              <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#8b1e2d]">
                Begin your journey
              </p>
              <h2 className="mt-2 font-serif text-2xl font-bold text-white sm:text-3xl">
                Create Parent Account
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#766765]">
                Create your secure account to begin your Amirtha Yogam journey.
              </p>
            </div>

            {registrationSuccess ? (
              <div className="py-10 text-center">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-[#d8bd91] bg-[#fbf4e9] text-4xl text-[#8b1e2d] shadow-[0_0_35px_rgba(139,30,45,.08)]">
                  ✓
                </div>

                <h3 className="mt-6 font-serif text-2xl font-bold text-white">
                  Registered successfully!
                </h3>

                <p className="mt-3 text-sm text-[#766765]">
                  Your account has been created successfully.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setRegistrationSuccess(false);
                    setMsg("");
                    setTab("login");
                  }}
                  className="gold-button mt-8 rounded-xl px-8 py-3 text-sm font-bold"
                >
                  Sign In to Your Account
                </button>
              </div>
            ) : (
              <form onSubmit={handleRegister} className="space-y-6">
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Full Name</label>
                    <input
                      required
                      placeholder="Enter your full name"
                      value={authForm.full_name}
                      onChange={(e) =>
                        setAuthForm({ ...authForm, full_name: e.target.value })
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Email Address</label>
                    <input
                      required
                      type="email"
                      placeholder="Enter your email"
                      value={authForm.email}
                      onChange={(e) =>
                        setAuthForm({ ...authForm, email: e.target.value })
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Mobile Number</label>
                    <input
                      required
                      type="tel"
                      inputMode="numeric"
                      placeholder="Enter mobile number"
                      value={authForm.mobile_number}
                      onChange={(e) =>
                        setAuthForm({ ...authForm, mobile_number: e.target.value })
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Profile Created By</label>
                    <select required value={authForm.profile_created_by} onChange={(e) => setAuthForm({ ...authForm, profile_created_by: e.target.value })} className={selectClass}>
                      <option value="Self">Myself</option>
                      <option value="Parent">Parent</option>
                      <option value="Sibling">Sibling</option>
                      <option value="Relative">Relative</option>
                      <option value="Friend">Friend</option>
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>Password</label>
                    <input
                      required
                      type="password"
                      minLength={8}
                      placeholder="Minimum 8 characters"
                      value={authForm.password}
                      onChange={(e) =>
                        setAuthForm({ ...authForm, password: e.target.value })
                      }
                      className={inputClass}
                    />
                  </div>


                </div>

                <div className="border-t border-white/10 pt-6">
                  <button
                    type="submit"
                    disabled={loading}
                    className="gold-button w-full rounded-xl py-4 text-sm font-bold tracking-wide disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {loading ? "Creating Account..." : "Create Account"}
                  </button>

                  <div className="mt-5 flex items-center gap-3 text-[11px] font-medium tracking-wide text-[#8b7d79]">
                    <span className="h-px flex-1 bg-[#eadfd4]" />OR CONTINUE WITH<span className="h-px flex-1 bg-[#eadfd4]" />
                  </div>
                  <button type="button" onClick={handleGoogleLogin} disabled={loading || !googleReady} className="mt-4 flex w-full items-center justify-center gap-3 rounded-full border border-[#e7ddd5] bg-white py-3 text-sm font-semibold text-[#514144] transition hover:border-[#c9ad83] hover:bg-[#fffdfa] disabled:cursor-not-allowed disabled:opacity-60">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#eee] font-bold text-[#4285F4]">G</span>{loading ? "Connecting..." : googleReady ? "Continue with Google" : "Loading Google..."}
                  </button>
                  <p className="mt-4 text-center text-xs text-[#8b7d79]">By registering, you agree to our terms and conditions.</p>
                </div>
              </form>
            )}
          </section>
        )}

        {/* Login */}
        {tab === "login" && (
          <section className="luxury-card card-entrance rounded-b-[1.5rem] border-t-0 p-6 sm:p-8">
            <div className="mb-8">
              <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#8b1e2d]">
                Welcome back
              </p>
              <h2 className="mt-2 font-serif text-2xl font-bold text-white">
                Sign In to Amirtha Yogam
              </h2>
              <p className="mt-3 text-sm text-[#766765]">
                Sign in to continue your matrimonial journey.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label className={labelClass}>Email Address</label>
                <input
                  required
                  type="email"
                  placeholder="Enter your email"
                  value={authForm.email}
                  onChange={(e) =>
                    setAuthForm({ ...authForm, email: e.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Password</label>
                <input
                  required
                  type="password"
                  placeholder="Enter your password"
                  value={authForm.password}
                  onChange={(e) =>
                    setAuthForm({ ...authForm, password: e.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="gold-button w-full rounded-xl py-4 text-sm font-bold disabled:opacity-50"
              >
                {loading ? "Signing In..." : "Sign In"}
              </button>
              <div className="flex items-center gap-3 py-1 text-[11px] font-medium tracking-wide text-[#8b7d79]">
                <span className="h-px flex-1 bg-[#eadfd4]" />OR CONTINUE WITH<span className="h-px flex-1 bg-[#eadfd4]" />
              </div>
              <button type="button" onClick={handleGoogleLogin} disabled={loading || !googleReady} className="flex w-full items-center justify-center gap-3 rounded-full border border-[#e7ddd5] bg-white py-3 text-sm font-semibold text-[#514144] transition hover:border-[#c9ad83] hover:bg-[#fffdfa] disabled:cursor-not-allowed disabled:opacity-60">
                <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#eee] font-bold text-[#4285F4]">G</span>{loading ? "Connecting..." : googleReady ? "Continue with Google" : "Loading Google..."}
              </button>
              <p className="text-center text-[11px] leading-5 text-[#8b7d79]">Your account details are protected. Never share your password with anyone.</p>
            </form>
          </section>
        )}

        {/* Profile Wizard */}
        {tab === "wizard" && (
          <section className="luxury-card card-entrance rounded-b-[1.5rem] border-t-0 p-6 sm:p-8">
            <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[.2em] text-[#d9b56d]">
                  Your details
                </p>
                <h2 className="mt-2 font-serif text-2xl font-bold text-white sm:text-3xl">
                  Matrimonial Profile
                </h2>
              </div>

              <span className="rounded-full border border-[#d9b56d]/30 bg-[#d9b56d]/10 px-4 py-2 text-xs font-semibold text-[#e9d19f]">
                Step {step} of 5
              </span>
            </div>

            <div className="mb-8 flex gap-2">
              {[1, 2, 3, 4, 5].map((number) => (
                <div
                  key={number}
                  className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${
                    number <= step ? "bg-[#d9b56d]" : "bg-white/15"
                  }`}
                />
              ))}
            </div>

            {/* Step 1 */}
            {step === 1 && (
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Display Name</label>
                  <input
                    required
                    value={wizard.full_name}
                    onChange={(e) =>
                      setWizard({ ...wizard, full_name: e.target.value })
                    }
                    className={inputClass}
                    placeholder="Display name"
                  />
                </div>

                <div>
                  <label className={labelClass}>Date of Birth</label>
                  <input type="date" required value={wizard.date_of_birth} onChange={(e) => setWizard({ ...wizard, date_of_birth: e.target.value })} className={inputClass} />
                </div>

                <div>
                  <label className={labelClass}>Age (calculated on submission)</label>
                  <input
                    type="number"
                    min={18}
                    max={70}
                    value={wizard.age}
                    onChange={(e) =>
                      setWizard({ ...wizard, age: Number(e.target.value) })
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Gender</label>
                  <select
                    value={wizard.gender}
                    onChange={(e) =>
                      setWizard({ ...wizard, gender: e.target.value })
                    }
                    className={selectClass}
                  >
                    <option value="Bride">Bride</option>
                    <option value="Groom">Groom</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Height (cm)</label>
                  <input
                    type="number"
                    value={wizard.height_cm}
                    onChange={(e) =>
                      setWizard({ ...wizard, height_cm: Number(e.target.value) })
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Marital Status</label>
                  <select
                    value={wizard.marital_status}
                    onChange={(e) =>
                      setWizard({ ...wizard, marital_status: e.target.value })
                    }
                    className={selectClass}
                  >
                    <option value="Never Married">Never Married</option>
                    <option value="Divorced">Divorced</option>
                    <option value="Widowed">Widowed</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Mother Tongue</label>
                  <input
                    value={wizard.mother_tongue}
                    onChange={(e) =>
                      setWizard({ ...wizard, mother_tongue: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Religion</label>
                  <input
                    value={wizard.religion}
                    onChange={(e) =>
                      setWizard({ ...wizard, religion: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Caste</label>
                  <input value={wizard.caste} onChange={(e) => setWizard({ ...wizard, caste: e.target.value })} className={inputClass} placeholder="Caste" />
                </div>

                <div>
                  <label className={labelClass}>Community</label>
                  <select
                    value={wizard.community}
                    onChange={(e) => setWizard({ ...wizard, community: e.target.value })}
                    className={selectClass}
                  >
                    <option value="">Select community</option>
                    <option value="Brahmin">Brahmin</option>
                    <option value="Chettiar">Chettiar</option>
                    <option value="Gounder">Gounder</option>
                    <option value="Mudaliar">Mudaliar</option>
                    <option value="Naidu">Naidu</option>
                    <option value="Nadar">Nadar</option>
                    <option value="Pillai">Pillai</option>
                    <option value="Reddy">Reddy</option>
                    <option value="Vanniyar">Vanniyar</option>
                    <option value="Vellalar">Vellalar</option>
                    <option value="Yadav">Yadav</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Sub-community</label>
                  <input
                    value={wizard.sub_community}
                    onChange={(e) => setWizard({ ...wizard, sub_community: e.target.value })}
                    className={inputClass}
                    placeholder="Type sub-community (optional)"
                  />
                </div>
              </div>
            )}

            {/* Step 2 */}
            {step === 2 && (
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Highest Education</label>
                  <input
                    value={wizard.education}
                    onChange={(e) =>
                      setWizard({ ...wizard, education: e.target.value })
                    }
                    className={inputClass}
                    placeholder="Education"
                  />
                </div>

                <div>
                  <label className={labelClass}>College / University</label>
                  <input
                    value={wizard.college}
                    onChange={(e) =>
                      setWizard({ ...wizard, college: e.target.value })
                    }
                    className={inputClass}
                    placeholder="College"
                  />
                </div>

                <div>
                  <label className={labelClass}>Occupation</label>
                  <input
                    value={wizard.occupation}
                    onChange={(e) =>
                      setWizard({ ...wizard, occupation: e.target.value })
                    }
                    className={inputClass}
                    placeholder="Occupation"
                  />
                </div>

                <div>
                  <label className={labelClass}>Annual Income</label>
                  <input
                    value={wizard.income}
                    onChange={(e) =>
                      setWizard({ ...wizard, income: e.target.value })
                    }
                    className={inputClass}
                    placeholder="Income range"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass}>Work Location</label>
                  <input
                    value={wizard.work_location}
                    onChange={(e) =>
                      setWizard({ ...wizard, work_location: e.target.value })
                    }
                    className={inputClass}
                    placeholder="Work location"
                  />
                </div>
              </div>
            )}

            {/* Step 3 */}
            {step === 3 && (
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Father's Name</label>
                  <input value={wizard.father_name} onChange={(e) => setWizard({ ...wizard, father_name: e.target.value })} className={inputClass} placeholder="Father's full name" />
                </div>
                <div>
                  <label className={labelClass}>Mother's Name</label>
                  <input value={wizard.mother_name} onChange={(e) => setWizard({ ...wizard, mother_name: e.target.value })} className={inputClass} placeholder="Mother's full name" />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Residential Address</label>
                  <textarea rows={3} value={wizard.address} onChange={(e) => setWizard({ ...wizard, address: e.target.value })} className={textareaClass} placeholder="Door number, street, area, city, state and PIN code" />
                </div>
                <div>
                  <label className={labelClass}>Father's Occupation</label>
                  <input
                    value={wizard.father_occ}
                    onChange={(e) =>
                      setWizard({ ...wizard, father_occ: e.target.value })
                    }
                    className={inputClass}
                    placeholder="Father's occupation"
                  />
                </div>

                <div>
                  <label className={labelClass}>Mother's Occupation</label>
                  <input
                    value={wizard.mother_occ}
                    onChange={(e) =>
                      setWizard({ ...wizard, mother_occ: e.target.value })
                    }
                    className={inputClass}
                    placeholder="Mother's occupation"
                  />
                </div>

                <div>
                  <label className={labelClass}>Family Type</label>
                  <select
                    value={wizard.family_type}
                    onChange={(e) =>
                      setWizard({ ...wizard, family_type: e.target.value })
                    }
                    className={selectClass}
                  >
                    <option value="Nuclear">Nuclear</option>
                    <option value="Joint">Joint</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Family Values</label>
                  <select
                    value={wizard.family_values}
                    onChange={(e) =>
                      setWizard({ ...wizard, family_values: e.target.value })
                    }
                    className={selectClass}
                  >
                    <option value="Traditional">Traditional</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Liberal">Liberal</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass}>Native Place</label>
                  <input
                    value={wizard.native_place}
                    onChange={(e) =>
                      setWizard({ ...wizard, native_place: e.target.value })
                    }
                    className={inputClass}
                    placeholder="Native place"
                  />
                </div>
              </div>
            )}

            {/* Step 4: Horoscope details */}
            {step === 4 && (
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Date of Birth</label>
                  <input type="date" value={wizard.date_of_birth} onChange={(e) => setWizard({ ...wizard, date_of_birth: e.target.value, rasi: "", nakshatra: "", lagnam: "" })} className={inputClass} max={new Date().toISOString().slice(0, 10)} />
                </div>
                <div>
                  <label className={labelClass}>Birth Time</label>
                  <input type="time" value={wizard.birth_time} onChange={(e) => setWizard({ ...wizard, birth_time: e.target.value, rasi: "", nakshatra: "", lagnam: "" })} className={inputClass} />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Birth Place (City / Town / Village)</label>
                  <input value={wizard.birth_place} onChange={(e) => setWizard({ ...wizard, birth_place: e.target.value, rasi: "", nakshatra: "", lagnam: "" })} className={inputClass} placeholder="Example: Chennai, Tamil Nadu, India" />
                </div>
                <div className="sm:col-span-2 rounded-xl border border-[#ead9c5] bg-[#faf7f2] p-4">
                  <p className="text-sm font-semibold text-[#8b1e2d]">Rasi, Nakshatram and Lagnam are calculated automatically.</p>
                  <p className="mt-1 text-xs leading-5 text-[#8b7d79]">Enter your date of birth, accurate birth time and birthplace. The server calculates the Vedic horoscope when you submit your complete profile. These values are not guessed from DOB alone.</p>
                </div>
                <div>
                  <label className={labelClass}>Gothram</label>
                  <input value={wizard.gothram} onChange={(e) => setWizard({ ...wizard, gothram: e.target.value })} className={inputClass} placeholder="Gothram (optional)" />
                </div>
                <div>
                  <label className={labelClass}>Preferred Location</label>
                  <input value={wizard.pref_location} onChange={(e) => setWizard({ ...wizard, pref_location: e.target.value })} className={inputClass} placeholder="Preferred location" />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Partner Expectations</label>
                  <textarea rows={4} value={wizard.pref_expectations} onChange={(e) => setWizard({ ...wizard, pref_expectations: e.target.value })} className={textareaClass} placeholder="Describe your expectations..." />
                </div>
              </div>
            )}

            {/* Step 5: Account creation — always the final step */}
            {step === 5 && (
              <div className="space-y-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#8b1e2d]">Final step</p>
                  <h3 className="mt-2 font-serif text-2xl font-bold text-[#302326]">Create Your Account</h3>
                  <p className="mt-2 text-sm text-[#766765]">Your biodata and photos are ready. Enter your contact and sign-in details to submit everything.</p>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Account Holder's Name</label>
                    <input required value={authForm.full_name} onChange={(e) => setAuthForm({ ...authForm, full_name: e.target.value })} className={inputClass} placeholder="Full name" />
                  </div>
                  <div>
                    <label className={labelClass}>Mobile Number</label>
                    <input required type="tel" value={authForm.mobile_number} onChange={(e) => setAuthForm({ ...authForm, mobile_number: e.target.value })} className={inputClass} placeholder="Mobile number" />
                  </div>
                  <div>
                    <label className={labelClass}>Email Address</label>
                    <input required type="email" value={authForm.email} onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })} className={inputClass} placeholder="Email address" />
                  </div>
                  <div>
                    <label className={labelClass}>Password</label>
                    <input required type="password" minLength={8} value={authForm.password} onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })} className={inputClass} placeholder="At least 8 characters" />
                  </div>
                  <div>
                    <label className={labelClass}>Profile Created By</label>
                    <select value={authForm.profile_created_by} onChange={(e) => setAuthForm({ ...authForm, profile_created_by: e.target.value })} className={selectClass}>
                      <option value="Self">Myself</option><option value="Parent">Parent</option><option value="Sibling">Sibling</option><option value="Relative">Relative</option><option value="Friend">Friend</option>
                    </select>
                  </div>
                </div>
                <p className="rounded-xl border border-[#ead9c5] bg-[#fbf7f2] p-4 text-xs leading-5 text-[#766765]">When you press Create Account, your account is created, you are signed in, and your completed biodata and selected photos are submitted.</p>
              </div>
            )}

            {/* Wizard navigation */}
            <div className="mt-9 flex justify-between border-t border-white/10 pt-6">
              <button
                type="button"
                disabled={step === 1 || loading}
                onClick={goToPreviousStep}
                className="rounded-xl border border-white/20 px-5 py-3 text-sm font-semibold text-white/75 transition hover:bg-white/10 disabled:opacity-30"
              >
                Previous
              </button>

              {step < 5 ? (
                <button
                  type="button"
                  disabled={loading}
                  onClick={goToNextStep}
                  className="gold-button rounded-xl px-7 py-3 text-sm font-bold disabled:opacity-50"
                >
                  Next Step
                </button>
              ) : (
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleSubmitProfile}
                  className="gold-button rounded-xl px-6 py-3 text-sm font-bold disabled:opacity-50"
                >
                  {loading ? "Creating Account & Saving Profile..." : "Create Account & Submit Profile"}
                </button>
              )}
            </div>
          </section>
        )}

        {/* Footer */}
        {tab === "wizard" && <footer className="mt-8 text-center">
          <div className="mx-auto mb-4 h-px w-24 bg-gradient-to-r from-transparent via-[#d9b56d]/50 to-transparent" />
          <p className="text-xs tracking-wide text-white/35">
            AMIRTHA YOGAM MATRIMONY · A JOURNEY TOGETHER
          </p>
        </footer>}
      </div>
    </main>
  );
}
