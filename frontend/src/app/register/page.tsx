
"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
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

const PENDING_PROFILE_KEY = "amirtha_pending_profile_setup";

const COMMUNITY_OPTIONS = [
  "Agamudayar", "Agarwal", "Agnikula Kshatriya", "Ahir", "Arora",
  "Arya Vysya", "Baniya", "Brahmin - Iyer", "Brahmin - Iyengar",
  "Brahmin - Madhwa", "Brahmin - Namboodiri", "Brahmin - Other",
  "Chettiar", "Devanga", "Gounder", "Gramani", "Jain - Digambar",
  "Jain - Shwetambar", "Jat", "Kamma", "Kapu", "Karuneegar",
  "Kongu Vellala Gounder", "Kshatriya", "Kulalar", "Kuruba",
  "Lingayat", "Maratha", "Marwari", "Mudaliar", "Mukkulathor",
  "Nadar", "Naidu", "Nair", "Pillai", "Reddy", "Saurashtra",
  "Scheduled Caste", "Scheduled Tribe", "Sengunthar", "Setti Balija",
  "Vanniyar", "Vellalar", "Vishwakarma", "Yadav",
  "Adi Dravidar", "Arunthathiyar", "Besta", "Bunt", "Chambhar",
  "Chandravanshi Kahar", "Ezhava", "Gavara", "Goud", "Gowda",
  "Gujjar", "Kallar", "Khatri", "Koli", "Komati",
  "Kuravan", "Mahar", "Mala", "Mangalorean", "Meena",
  "Nayak", "Padmasali", "Parkava Kulam", "Pattinavar",
  "Rajput", "Ramgarhia", "Saliya", "Sathwara", "Thakur",
  "Thiyya", "Vokkaliga", "Other"
] as const;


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

function calculateAgeFromDateOfBirth(value: string): number | null {
  if (!value) return null;
  const dob = new Date(`${value}T00:00:00`);
  if (Number.isNaN(dob.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) age--;
  return age;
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
      const pendingProfile = window.localStorage.getItem(PENDING_PROFILE_KEY) === "true";
      if (active) setOnboardingStarted(pendingProfile);

      const token = getAccessToken();

      if (!token) {
        if (active) setAuthChecking(false);
        return;
      }

      try {
        await getMe();

        if (!active) return;

        setIsAuthenticated(true);

        // The profile wizard is available only after a successful new registration.
        if (requestedTab === "wizard" && pendingProfile) {
          setTab("wizard");
        } else if (requestedTab === "wizard" && !pendingProfile) {
          router.replace("/dashboard");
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
  const [registrationStep, setRegistrationStep] = useState(1);
  const [profileCreatedFor, setProfileCreatedFor] = useState("Myself");
  const [onboardingStarted, setOnboardingStarted] = useState(false);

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
      const continueProfileSetup =
        onboardingStarted || window.localStorage.getItem(PENDING_PROFILE_KEY) === "true";
      setIsAuthenticated(true);
      if (continueProfileSetup) setTab("wizard");
      router.push(continueProfileSetup ? "/register?tab=wizard" : "/dashboard");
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
    date_of_birth: "",
    age: 18,
    height_cm: 163,
    marital_status: "Never Married",
    mother_tongue: "Tamil",
    religion: "Hindu",
    community: "",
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

  async function handleRegister(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setMsg("");
    setRegistrationSuccess(false);

    try {
      const creatorCategory =
        profileCreatedFor === "Myself"
          ? "Self"
          : ["Daughter", "Son"].includes(profileCreatedFor)
            ? "Parent"
            : ["Sister", "Brother"].includes(profileCreatedFor)
              ? "Sibling"
              : "Relative";

      await registerUser({
        ...authForm,
        profile_created_by: creatorCategory,
        email: authForm.email.trim().toLowerCase(),
        full_name: authForm.full_name.trim(),
        mobile_number: authForm.mobile_number.trim(),
      });
      window.localStorage.setItem(PENDING_PROFILE_KEY, "true");
      setOnboardingStarted(true);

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

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setMsg("");

    try {
      await loginUser(
        authForm.email.trim().toLowerCase(),
        authForm.password
      );

      const continueProfileSetup =
        onboardingStarted || window.localStorage.getItem(PENDING_PROFILE_KEY) === "true";
      setIsAuthenticated(true);
      if (continueProfileSetup) setTab("wizard");
      router.push(continueProfileSetup ? "/register?tab=wizard" : "/dashboard");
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
    if (step !== 4) {
      setMsg("Please complete all four steps before submitting.");
      return;
    }

    if (loading) return;

    setLoading(true);
    setMsg("");

    try {
      const calculatedAge = calculateAgeFromDateOfBirth(wizard.date_of_birth);
      if (!wizard.date_of_birth || calculatedAge === null) {
        throw new Error("Please select your date of birth.");
      }
      if (calculatedAge < 18 || calculatedAge > 100) {
        throw new Error("You must be at least 18 years old and enter a valid date of birth.");
      }
      if (!wizard.birth_time) {
        throw new Error("Please enter your exact birth time to calculate your horoscope.");
      }
      if (!wizard.birth_place.trim()) {
        throw new Error("Please enter your birthplace to calculate your horoscope.");
      }

      if (selectedPhotos.length > 5) {
        throw new Error("You can upload a maximum of 5 photos.");
      }

      const oversizedPhoto = selectedPhotos.find(
        (file) => file.size > 5 * 1024 * 1024
      );

      if (oversizedPhoto) {
        throw new Error(`"${oversizedPhoto.name}" is larger than 5 MB.`);
      }

      const res = await createOrUpdateProfile({ ...wizard, age: calculatedAge });

      if (selectedPhotos.length > 0) {
        await uploadProfilePhotos(selectedPhotos);
      }

      window.localStorage.removeItem(PENDING_PROFILE_KEY);
      setOnboardingStarted(false);
      setMsg(
        `Profile ${res.profile_code} submitted (${res.status})! Photos are awaiting admin approval.`
      );

      router.push("/dashboard");
    } catch (err) {
      setMsg(
        err instanceof Error
          ? err.message
          : "Could not save profile. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function goToNextStep() {
    if (loading || step >= 4) return;

    setStep((current) => Math.min(4, current + 1));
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

  if (!isAuthenticated && tab === "landing") {
    return (
      <main className="relative flex min-h-screen flex-col overflow-x-hidden bg-[#fff9f1] text-[#351b20] lg:h-screen lg:min-h-0 lg:overflow-hidden">
        <header className="relative z-20 h-[58px] shrink-0 border-b border-[#eadcc9] bg-[#fffaf4]/95">
          <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-7 lg:px-10">
            <a href="/" className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[#8b1e2d] font-serif text-[27px] font-bold text-white shadow-sm">அ</span>
              <span className="min-w-0">
                <span className="block font-serif text-[17px] font-bold leading-tight text-[#6f1826] sm:text-[19px]">Amirtha Yogam</span>
                <span className="block text-[10px] leading-tight text-[#806d68] sm:text-xs">அமிர்த யோகம் மேட்ரிமோனி</span>
              </span>
            </a>
            <nav className="flex shrink-0 items-center gap-4 text-xs font-semibold text-[#3f3431] sm:gap-7 sm:text-sm">
              <a href="/" className="transition hover:text-[#8b1e2d]">Home</a>
              <a href="/#about" className="hidden transition hover:text-[#8b1e2d] sm:inline">About</a>
              <a href="/#help" className="hidden transition hover:text-[#8b1e2d] sm:inline">Help</a>
            </nav>
          </div>
        </header>

        <div className="relative mx-auto flex w-full max-w-[1280px] flex-1 flex-col justify-center px-4 py-3 sm:px-7 lg:min-h-0 lg:px-10 lg:py-2">
          <div aria-hidden="true" className="pointer-events-none absolute -left-24 top-28 h-56 w-56 rounded-full border border-[#ead8b8]/50" />
          <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-44 h-64 w-64 rounded-full border border-[#ead8b8]/50" />

          <section className="relative shrink-0 text-center">
            <div aria-hidden="true" className="mb-0 font-serif text-[30px] leading-[0.8] text-[#c49a43] sm:text-[34px]">♧</div>
            <div className="flex items-center justify-center gap-2 sm:gap-5">
              <span aria-hidden="true" className="hidden font-serif text-3xl text-[#c49a43] sm:inline">❧</span>
              <h1 className="font-serif text-[clamp(23px,3vw,42px)] font-bold leading-[1.12] tracking-wide text-[#861c2b]">
                மங்கலம் பொங்கும்<br />இல்லற வாழ்க்கை சுபம்
              </h1>
              <span aria-hidden="true" className="hidden font-serif text-3xl text-[#c49a43] sm:inline">❧</span>
            </div>
          </section>

          <section className="relative mx-auto mt-3 w-full max-w-[1000px] shrink-0 lg:mt-3">
            <div className="rounded-[2.5rem] border-[3px] border-[#c9a45b] bg-[#fffdf8] p-[6px] shadow-[0_12px_32px_rgba(104,65,39,0.13)] sm:p-2">
              <div className="relative overflow-hidden rounded-[2rem] bg-[#ead8c4]">
                <img
                  src="/images/heritage-5.jpg"
                  alt="Traditional Tamil wedding couple"
                  className="h-[clamp(190px,31vh,300px)] w-full object-cover object-[center_38%]"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#4a241c]/25 to-transparent" />
              </div>
              <section className="relative z-10 mx-auto -mt-12 w-[96%] rounded-[1.55rem] border border-[#ead8c5] bg-[#fffaf4] px-3 py-3 shadow-[0_9px_24px_rgba(78,42,32,0.18)] sm:-mt-[66px] sm:px-6 sm:py-4">
                <h2 className="text-center font-serif text-base font-bold text-[#5e1724] sm:text-xl">
                  Which type of user are you?
                </h2>
                <div aria-hidden="true" className="mx-auto my-1.5 flex max-w-40 items-center justify-center gap-2 text-[#b48b3e]">
                  <span className="h-px flex-1 bg-[#c9a45b]" /><span className="text-base">❧</span><span className="h-px flex-1 bg-[#c9a45b]" />
                </div>
                <div className="grid grid-cols-2 gap-2 sm:gap-0">
                  <div className="px-1 py-1 text-center sm:border-r sm:border-[#d9c9b9] sm:px-5">
                    <div aria-hidden="true" className="mx-auto mb-1 flex h-9 w-9 items-center justify-center rounded-full bg-[#f7e7e3] text-xl text-[#8b1e2d] sm:h-11 sm:w-11 sm:text-2xl">♙+</div>
                    <h3 className="font-serif text-sm font-bold text-[#6e1826] sm:text-base">New User</h3>
                    <p className="mx-auto mt-1 max-w-[230px] text-[10px] leading-4 text-[#6f625e] sm:text-xs sm:leading-5">
                      Create your account and begin your matrimonial journey.
                    </p>
                    <button
                      type="button"
                      onClick={() => { setTab("register"); setMsg(""); setRegistrationSuccess(false); }}
                      className="mt-2 inline-flex min-h-9 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#7c1726] to-[#a62b3b] px-4 text-[11px] font-bold text-white shadow-md transition hover:shadow-lg sm:min-h-10 sm:px-6 sm:text-sm"
                    >
                      Create New Account <span aria-hidden="true">→</span>
                    </button>
                  </div>
                  <div className="px-1 py-1 text-center sm:px-5">
                    <div aria-hidden="true" className="mx-auto mb-1 flex h-9 w-9 items-center justify-center rounded-full bg-[#f7e7e3] text-xl text-[#8b1e2d] sm:h-11 sm:w-11 sm:text-2xl">♙</div>
                    <h3 className="font-serif text-sm font-bold text-[#6e1826] sm:text-base">Existing User</h3>
                    <p className="mx-auto mt-1 max-w-[230px] text-[10px] leading-4 text-[#6f625e] sm:text-xs sm:leading-5">
                      Already registered? Sign in to continue to your account.
                    </p>
                    <button
                      type="button"
                      onClick={() => { setTab("login"); setMsg(""); setRegistrationSuccess(false); }}
                      className="mt-2 inline-flex min-h-9 items-center justify-center gap-2 rounded-full border-2 border-[#8b1e2d] px-5 text-[11px] font-bold text-[#811b2a] transition hover:bg-[#8b1e2d] hover:text-white sm:min-h-10 sm:px-7 sm:text-sm"
                    >
                      Sign In <span aria-hidden="true">→</span>
                    </button>
                  </div>
                </div>
              </section>
            </div>
          </section>

          <section className="relative mx-auto mt-3 w-full max-w-[1000px] shrink-0 rounded-[1.1rem] border-[1.5px] border-[#c9a45b] bg-[#fffaf2] px-4 py-2.5 shadow-sm sm:px-6">
            <span aria-hidden="true" className="absolute left-1 top-0 text-lg text-[#c9a45b]">❧</span>
            <span aria-hidden="true" className="absolute right-1 top-0 rotate-90 text-lg text-[#c9a45b]">❧</span>
            <span aria-hidden="true" className="absolute bottom-0 left-1 -rotate-90 text-lg text-[#c9a45b]">❧</span>
            <span aria-hidden="true" className="absolute bottom-0 right-1 rotate-180 text-lg text-[#c9a45b]">❧</span>
            <div className="flex items-center justify-center gap-3 sm:gap-5">
              <div aria-hidden="true" className="hidden shrink-0 font-serif text-4xl leading-none text-[#9b8157] sm:block">திரு</div>
              <div className="min-w-0 flex-1 text-center">
                <span className="mb-1 inline-flex rounded-full bg-[#8b1e2d] px-3 py-1 font-serif text-[11px] font-bold text-white sm:text-xs">திருக்குறள் · 45</span>
                <p className="font-serif text-[clamp(12px,1.35vw,17px)] font-bold leading-snug text-[#861c2b]">
                  அன்பும் அறனும் உடைத்தாயின் இல்வாழ்க்கை பண்பும் பயனும் அது
                </p>
                <p className="mt-1 text-[10px] leading-snug text-[#514643] sm:text-xs">
                  “If family life is rooted in love and virtue, that itself is its grace and true fruit.”
                  <span className="ml-2 whitespace-nowrap font-bold text-[#3d302d]">— Tiruvalluvar</span>
                </p>
              </div>
            </div>
          </section>

          <footer className="mx-auto mt-2 grid w-full max-w-[1000px] shrink-0 grid-cols-3 items-center border-t border-[#e6d8c5] py-2 text-center">
            <div className="flex items-center justify-center gap-1.5 text-[#8b1e2d] sm:gap-2">
              <span className="text-xl sm:text-2xl">♢</span><span className="text-left"><strong className="block text-[10px] sm:text-xs">Verified Profiles</strong><small className="hidden text-[10px] text-[#675b57] sm:block">சரிபார்க்கப்பட்ட சுயவிவரங்கள்</small></span>
            </div>
            <div className="flex items-center justify-center gap-1.5 border-x border-[#d9c9b9] text-[#8b1e2d] sm:gap-2">
              <span className="text-xl sm:text-2xl">♧</span><span className="text-left"><strong className="block text-[10px] sm:text-xs">Family Oriented</strong><small className="hidden text-[10px] text-[#675b57] sm:block">குடும்ப நம்பிக்கை</small></span>
            </div>
            <div className="flex items-center justify-center gap-1.5 text-[#8b1e2d] sm:gap-2">
              <span className="text-xl sm:text-2xl">♙</span><span className="text-left"><strong className="block text-[10px] sm:text-xs">100% Privacy</strong><small className="hidden text-[10px] text-[#675b57] sm:block">தனியுரிமை பாதுகாப்பு</small></span>
            </div>
          </footer>
        </div>
      </main>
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
          <button type="button" onClick={() => setTab("landing")} aria-label="Back to user selection" className="rounded-full p-2 text-[#806d69] transition hover:bg-[#f8f1e9] hover:text-[#8b1e2d]">
            <span className="text-2xl leading-none">×</span>
          </button>
        </header>

        {/* Sign In / Register Account tabs */}
        {tab !== "wizard" && (
          <div className="grid grid-cols-2 gap-1 rounded-none border-x border-[#ead9c5] bg-white px-5 py-3">
            {[{ value: "register", label: "Register Account" }, { value: "login", label: "Sign In" }].map((item) => (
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
                : "border-blue-200 bg-blue-50 text-blue-800"
            }`}
          >
            <div className="flex items-center gap-3">
              {registrationSuccess ? (
                <span className="text-xl text-[#8b1e2d]">✓</span>
              ) : (
                <svg
                  className="h-5 w-5 shrink-0 text-blue-600"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 16v-4M12 8h.01" />
                </svg>
              )}
              <span>{msg}</span>
            </div>
          </div>
        )}

        {/* Registration onboarding */}
        {tab === "register" && (
          <section className="luxury-card card-entrance rounded-b-[1.5rem] border-t-0 p-6 sm:p-8">
            <div className="mb-7">
              <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#8b1e2d]">
                Begin your journey
              </p>
              <h2 className="mt-2 font-serif text-2xl font-bold text-white sm:text-3xl">
                Create Your Matrimony Profile
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#766765]">
                Complete these quick steps to get started with Amirtha Yogam.
              </p>
            </div>

            <div className="mb-7 flex gap-2">
              {[1, 2, 3].map((number) => (
                <div key={number} className="flex-1">
                  <div className={`h-1.5 rounded-full ${number <= registrationStep ? "bg-[#8b1e2d]" : "bg-[#eadfd4]"}`} />
                  <p className={`mt-2 text-center text-[11px] font-semibold ${number === registrationStep ? "text-[#8b1e2d]" : "text-[#9b8580]"}`}>
                    {number === 1 ? "Profile details" : number === 2 ? "Photo & language" : "Account"}
                  </p>
                </div>
              ))}
            </div>

            {registrationSuccess ? (
              <div className="py-8 text-center">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-[#d8bd91] bg-[#fbf4e9] text-4xl text-[#8b1e2d]">✓</div>
                <h3 className="mt-6 font-serif text-2xl font-bold text-white">Account created successfully!</h3>
                <p className="mt-3 text-sm leading-6 text-[#766765]">
                  Please sign in with the email and password you just registered. We will then continue to your matrimonial profile.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setRegistrationSuccess(false);
                    setMsg("");
                    setTab("login");
                  }}
                  className="gold-button mt-8 w-full rounded-xl py-4 text-sm font-bold"
                >
                  Continue to Sign In
                </button>
              </div>
            ) : (
              <>
                {registrationStep === 1 && (
                  <div className="space-y-5">
                    <div>
                      <label className={labelClass}>Select Community</label>
                      <input
                        required
                        list="amirtha-community-options"
                        value={wizard.community}
                        onChange={(e) => setWizard({ ...wizard, community: e.target.value })}
                        className={inputClass}
                        placeholder="Type to search or select a community"
                      />
                      <datalist id="amirtha-community-options">
                        {COMMUNITY_OPTIONS.map((community) => (
                          <option key={community} value={community} />
                        ))}
                      </datalist>
                      <p className="mt-1 text-xs text-[#8b7d79]">Start typing to find a community, then choose a suggested option.</p>
                    </div>

                    <div>
                      <label className={labelClass}>Profile Created For</label>
                      <select
                        required
                        value={profileCreatedFor}
                        onChange={(e) => setProfileCreatedFor(e.target.value)}
                        className={selectClass}
                      >
                        <option value="Myself">Myself</option>
                        <option value="Daughter">Daughter</option>
                        <option value="Son">Son</option>
                        <option value="Sister">Sister</option>
                        <option value="Brother">Brother</option>
                        <option value="Relative">Relative</option>
                        <option value="Friend">Friend</option>
                      </select>
                    </div>

                    <div>
                      <label className={labelClass}>Profile Name</label>
                      <input
                        required
                        value={wizard.full_name}
                        onChange={(e) => setWizard({ ...wizard, full_name: e.target.value })}
                        className={inputClass}
                        placeholder="Enter the name of the person"
                      />
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                      <div>
                        <label className={labelClass}>Profile Gender</label>
                        <select
                          value={wizard.gender}
                          onChange={(e) => setWizard({ ...wizard, gender: e.target.value })}
                          className={selectClass}
                        >
                          <option value="Bride">Bride</option>
                          <option value="Groom">Groom</option>
                        </select>
                      </div>
                      <div>
                        <label className={labelClass}>Marital Status</label>
                        <select
                          value={wizard.marital_status}
                          onChange={(e) => setWizard({ ...wizard, marital_status: e.target.value })}
                          className={selectClass}
                        >
                          <option value="Never Married">Never Married</option>
                          <option value="Divorced">Divorced</option>
                          <option value="Widowed">Widowed</option>
                        </select>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!wizard.community.trim() || !wizard.full_name.trim() || loading}
                      onClick={() => {
                        setAuthForm({ ...authForm, full_name: wizard.full_name });
                        setRegistrationStep(2);
                        setMsg("");
                      }}
                      className="gold-button w-full rounded-xl py-4 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Continue to Step 2
                    </button>
                  </div>
                )}

                {registrationStep === 2 && (
                  <div className="space-y-5">
                    <div>
                      <label className={labelClass}>Mother Tongue</label>
                      <select
                        required
                        value={wizard.mother_tongue}
                        onChange={(e) => setWizard({ ...wizard, mother_tongue: e.target.value })}
                        className={selectClass}
                      >
                        {["Tamil", "Telugu", "Malayalam", "Kannada", "Hindi", "English", "Bengali", "Marathi", "Gujarati", "Punjabi", "Urdu", "Odia", "Assamese", "Konkani", "Sanskrit", "Other"].map((language) => (
                          <option key={language} value={language}>{language}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className={labelClass}>Profile Photos (up to 5)</label>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        onChange={(e) => {
                          const files = Array.from(e.target.files ?? []);
                          if (files.length > 5) {
                            setMsg("Please select a maximum of 5 photos.");
                            setSelectedPhotos(files.slice(0, 5));
                            return;
                          }
                          setSelectedPhotos(files);
                          setMsg("");
                        }}
                        className={`${inputClass} h-auto py-3`}
                      />
                      <p className="mt-2 text-xs leading-5 text-[#8b7d79]">
                        You can select up to 5 photos. Each photo must be 5 MB or smaller. Photos will be uploaded when you submit your completed profile after signing in.
                      </p>
                      {selectedPhotos.length > 0 && (
                        <p className="mt-2 text-xs font-semibold text-[#8b1e2d]">
                          {selectedPhotos.length} photo(s) selected.
                        </p>
                      )}
                    </div>

                    <div className="flex gap-3">
                      <button type="button" onClick={() => setRegistrationStep(1)} className="w-1/3 rounded-xl border border-[#ead9c5] py-4 text-sm font-semibold text-[#8b1e2d]">
                        Back
                      </button>
                      <button type="button" onClick={() => { setRegistrationStep(3); setMsg(""); }} className="gold-button flex-1 rounded-xl py-4 text-sm font-bold">
                        Continue to Registration
                      </button>
                    </div>
                  </div>
                )}

                {registrationStep === 3 && (
                  <form onSubmit={handleRegister} className="space-y-5">
                    <div>
                      <label className={labelClass}>Account Holder Name</label>
                      <input
                        required
                        value={authForm.full_name}
                        onChange={(e) => setAuthForm({ ...authForm, full_name: e.target.value })}
                        className={inputClass}
                        placeholder="Enter your name"
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Email Address</label>
                      <input
                        required
                        type="email"
                        value={authForm.email}
                        onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                        className={inputClass}
                        placeholder="Enter your email"
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Mobile Number</label>
                      <input
                        required
                        type="tel"
                        inputMode="numeric"
                        value={authForm.mobile_number}
                        onChange={(e) => setAuthForm({ ...authForm, mobile_number: e.target.value })}
                        className={inputClass}
                        placeholder="Enter mobile number"
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Password</label>
                      <input
                        required
                        type="password"
                        minLength={8}
                        value={authForm.password}
                        onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                        className={inputClass}
                        placeholder="Minimum 8 characters"
                      />
                    </div>
                    <div className="flex gap-3 border-t border-[#eadfd4] pt-5">
                      <button type="button" onClick={() => setRegistrationStep(2)} className="w-1/3 rounded-xl border border-[#ead9c5] py-4 text-sm font-semibold text-[#8b1e2d]">
                        Back
                      </button>
                      <button type="submit" disabled={loading} className="gold-button flex-1 rounded-xl py-4 text-sm font-bold disabled:opacity-50">
                        {loading ? "Creating Account..." : "Create Account"}
                      </button>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] font-medium tracking-wide text-[#8b7d79]">
                      <span className="h-px flex-1 bg-[#eadfd4]" />OR CONTINUE WITH<span className="h-px flex-1 bg-[#eadfd4]" />
                    </div>
                    <button type="button" onClick={handleGoogleLogin} disabled={loading || !googleReady} className="flex w-full items-center justify-center gap-3 rounded-full border border-[#e7ddd5] bg-white py-3 text-sm font-semibold text-[#514144] disabled:opacity-60">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#eee] font-bold text-[#4285F4]">G</span>
                      {loading ? "Connecting..." : googleReady ? "Continue with Google" : "Loading Google..."}
                    </button>
                  </form>
                )}
              </>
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
        {tab === "wizard" && isAuthenticated && onboardingStarted && (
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
                Step {step} of 4
              </span>
            </div>

            <div className="mb-8 flex gap-2">
              {[1, 2, 3, 4].map((number) => (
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
                  <input
                    type="date"
                    required
                    max={new Date().toISOString().slice(0, 10)}
                    value={wizard.date_of_birth}
                    onChange={(e) => {
                      const date_of_birth = e.target.value;
                      const age = calculateAgeFromDateOfBirth(date_of_birth);
                      setWizard({ ...wizard, date_of_birth, age: age ?? 0 });
                    }}
                    className={inputClass}
                  />
                  <p className="mt-1 text-xs text-[#8b7d79]">Enter the date from the calendar. Age is calculated automatically.</p>
                </div>

                <div>
                  <label className={labelClass}>Calculated Age</label>
                  <input type="number" value={wizard.age || ""} readOnly className={`${inputClass} bg-[#faf7f2]`} placeholder="Select date of birth" />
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
                  <label className={labelClass}>Community</label>
                  <input
                    value={wizard.community}
                    onChange={(e) =>
                      setWizard({ ...wizard, community: e.target.value })
                    }
                    className={inputClass}
                    placeholder="Community"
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

            {/* Step 4 */}
            {step === 4 && (
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Birth Time</label>
                  <input type="time" value={wizard.birth_time} onChange={(e) => setWizard({ ...wizard, birth_time: e.target.value })} className={inputClass} />
                  <p className="mt-1 text-xs text-[#8b7d79]">Use the time recorded by your family, if known.</p>
                </div>

                <div>
                  <label className={labelClass}>Birth Place</label>
                  <input value={wizard.birth_place} onChange={(e) => setWizard({ ...wizard, birth_place: e.target.value })} className={inputClass} placeholder="City / Town / Village" />
                </div>

                <div className="sm:col-span-2 rounded-xl border border-[#ead9c5] bg-[#faf7f2] p-4">
                  <p className="text-sm font-semibold text-[#8b1e2d]">
                    Rasi, Nakshatra and Lagnam are calculated automatically.
                  </p>
                  <p className="mt-1 text-xs leading-5 text-[#8b7d79]">
                    Enter the correct date of birth, exact birth time and birthplace.
                    The horoscope details will be calculated when you submit your profile.
                  </p>
                </div>

                <div>
                  <label className={labelClass}>Gothram</label>
                  <input
                    value={wizard.gothram}
                    onChange={(e) =>
                      setWizard({ ...wizard, gothram: e.target.value })
                    }
                    className={inputClass}
                    placeholder="Gothram"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass}>Preferred Location</label>
                  <input
                    value={wizard.pref_location}
                    onChange={(e) =>
                      setWizard({ ...wizard, pref_location: e.target.value })
                    }
                    className={inputClass}
                    placeholder="Preferred location"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass}>Partner Expectations</label>
                  <textarea
                    rows={4}
                    value={wizard.pref_expectations}
                    onChange={(e) =>
                      setWizard({ ...wizard, pref_expectations: e.target.value })
                    }
                    className={textareaClass}
                    placeholder="Describe your expectations..."
                  />
                </div>

                {/* Profile wizard photo upload */}
                <div className="sm:col-span-2 rounded-2xl border border-[#d9b56d]/20 bg-white/[0.04] p-5">
                  <h3 className="font-semibold text-[#e7cc98]">
                    Profile Photos
                  </h3>

                  <p className="mt-2 text-xs leading-5 text-white/50">
                    Upload up to 5 clear photos. Each photo must be 5 MB or
                    smaller. Photos will be sent for admin approval.
                  </p>

                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={(e) => {
                      const files = Array.from(e.target.files || []);

                      if (files.length > 5) {
                        setMsg("Please select no more than 5 photos.");
                        e.target.value = "";
                        setSelectedPhotos([]);
                        return;
                      }

                      const invalid = files.find(
                        (file) =>
                          ![
                            "image/jpeg",
                            "image/png",
                            "image/webp",
                          ].includes(file.type) ||
                          file.size > 5 * 1024 * 1024
                      );

                      if (invalid) {
                        setMsg(
                          `${invalid.name}: choose a JPG, PNG, or WEBP image up to 5 MB.`
                        );
                        e.target.value = "";
                        setSelectedPhotos([]);
                        return;
                      }

                      setMsg("");
                      setSelectedPhotos(files);
                    }}
                    className="mt-4 block w-full text-sm text-white/70 file:mr-3 file:rounded-lg file:border-0 file:bg-[#d9b56d] file:px-4 file:py-2 file:text-sm file:font-bold file:text-[#26140e] hover:file:bg-[#f0d49b]"
                  />

                  {selectedPhotos.length > 0 && (
                    <div className="mt-4 space-y-2">
                      <p className="text-xs font-semibold text-[#e7cc98]">
                        {selectedPhotos.length} photo(s) selected
                      </p>

                      {selectedPhotos.map((file, index) => (
                        <p
                          key={`${file.name}-${index}`}
                          className="truncate text-xs text-white/60"
                        >
                          {index + 1}. {file.name} (
                          {(file.size / (1024 * 1024)).toFixed(2)} MB)
                        </p>
                      ))}

                      <button
                        type="button"
                        onClick={() => setSelectedPhotos([])}
                        className="text-xs font-semibold text-[#e7cc98] hover:underline"
                      >
                        Remove selected photos
                      </button>
                    </div>
                  )}
                </div>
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

              {step < 4 ? (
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
                  {loading ? "Submitting..." : "Submit Profile"}
                </button>
              )}
            </div>
          </section>
        )}

        {/* Footer */}
        {tab === "wizard" && isAuthenticated && onboardingStarted && <footer className="mt-8 text-center">
          <div className="mx-auto mb-4 h-px w-24 bg-gradient-to-r from-transparent via-[#d9b56d]/50 to-transparent" />
          <p className="text-xs tracking-wide text-white/35">
            AMIRTHA YOGAM MATRIMONY · A JOURNEY TOGETHER
          </p>
        </footer>}
      </div>
    </main>
  );
}
