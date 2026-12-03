
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  createOrUpdateProfile,
  loginUser,
  registerUser,
  verifyOtp,
} from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();

  const [tab, setTab] = useState<"register" | "login" | "wizard">("register");
  const [msg, setMsg] = useState("");
  const [otpPending, setOtpPending] = useState(false);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);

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
    age: 26,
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
    rasi: "Mesham",
    nakshatra: "Ashwini",
    lagnam: "Simham",
    gothram: "",
    pref_location: "Chennai / Tamil Nadu",
    pref_expectations: "",
  });

  async function handleRegister(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setMsg("");

    try {
      await registerUser({
        ...authForm,
        email: authForm.email.trim().toLowerCase(),
        full_name: authForm.full_name.trim(),
        mobile_number: authForm.mobile_number.trim(),
      });

      setOtpPending(true);
      setOtp("");

      setMsg(
        "Account created successfully! Enter the six-digit OTP sent to your mobile number."
      );
    } catch (err) {
      setMsg(
        err instanceof Error ? err.message : "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading) return;

    if (!/^\d{6}$/.test(otp)) {
      setMsg("Please enter a valid six-digit OTP.");
      return;
    }

    setLoading(true);
    setMsg("");

    try {
      await verifyOtp(authForm.mobile_number.trim(), otp);

      await loginUser(
        authForm.email.trim().toLowerCase(),
        authForm.password
      );

      setWizard((w) => ({
        ...w,
        full_name: authForm.full_name,
        gender: authForm.gender,
        marital_status: authForm.marital_status,
      }));

      setOtpPending(false);
      setTab("wizard");
      setMsg(
        "Mobile number verified successfully! Complete your matrimonial profile below."
      );
    } catch (err) {
      setMsg(
        err instanceof Error ? err.message : "OTP verification failed. Please try again."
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

      setMsg("Signed in successfully!");
      router.push("/dashboard");
    } catch (err) {
      setMsg(
        err instanceof Error ? err.message : "Invalid email or password."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmitProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setMsg("");

    try {
      const res = await createOrUpdateProfile(wizard);

      setMsg(`Profile ${res.profile_code} submitted (${res.status})!`);
      router.push("/dashboard");
    } catch (err) {
      setMsg(
        err instanceof Error ? err.message : "Could not save profile."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-[calc(100vh-4rem)] bg-gradient-to-br from-[#2C0B10] via-[#4A1219] to-[#1A1A1D] py-12 px-4 overflow-hidden">
      {/* Soft Champagne & Rose Ambient Glows */}
      <div
        className="pointer-events-none absolute -top-32 -left-32 w-96 h-96 rounded-full bg-[#B88A36]/20 blur-3xl"
        aria-hidden="true"
      />

      <div
        className="pointer-events-none absolute -bottom-32 -right-32 w-[28rem] h-[28rem] rounded-full bg-[#7A1C24]/35 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-3xl mx-auto space-y-6">
        {/* Navigation Tabs */}
        <div className="flex gap-2 bg-white/10 backdrop-blur-md p-1.5 rounded-2xl border border-white/15 shadow-lg w-fit">
          {(["register", "login", "wizard"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                if (!loading) {
                  setTab(t);
                  setMsg("");
                }
              }}
              className={`px-4 py-2 rounded-xl text-sm font-semibold capitalize transition ${
                tab === t
                  ? "bg-gold text-charcoal shadow-sm"
                  : "text-stone-200 hover:text-white"
              }`}
            >
              {t === "wizard" ? "Profile Wizard" : t}
            </button>
          ))}
        </div>

        {/* Message */}
        {msg && (
          <div
            role="status"
            aria-live="polite"
            className="p-4 rounded-xl bg-gold-light border border-gold/40 text-sm font-medium text-charcoal"
          >
            {msg}
          </div>
        )}

        {/* Registration Form */}
        {tab === "register" && !otpPending && (
          <form
            onSubmit={handleRegister}
            className="bg-white/95 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl p-6 sm:p-8 space-y-5"
          >
            <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-burgundy">
              Create Your Account
            </h1>

            <div className="grid sm:grid-cols-2 gap-4">
              <input
                required
                placeholder="Full Name"
                value={authForm.full_name}
                onChange={(e) =>
                  setAuthForm({ ...authForm, full_name: e.target.value })
                }
                className="h-11 px-3 rounded-xl border border-stone-200 bg-stone-50/80 text-sm focus:bg-white focus:border-burgundy focus:outline-none"
              />

              <input
                required
                type="email"
                placeholder="Email Address"
                value={authForm.email}
                onChange={(e) =>
                  setAuthForm({ ...authForm, email: e.target.value })
                }
                className="h-11 px-3 rounded-xl border border-stone-200 bg-stone-50/80 text-sm focus:bg-white focus:border-burgundy focus:outline-none"
              />

              <input
                required
                type="tel"
                inputMode="numeric"
                placeholder="Mobile Number"
                value={authForm.mobile_number}
                onChange={(e) =>
                  setAuthForm({
                    ...authForm,
                    mobile_number: e.target.value,
                  })
                }
                className="h-11 px-3 rounded-xl border border-stone-200 bg-stone-50/80 text-sm focus:bg-white focus:border-burgundy focus:outline-none"
              />

              <input
                required
                type="password"
                minLength={8}
                placeholder="Password (8+ characters)"
                value={authForm.password}
                onChange={(e) =>
                  setAuthForm({ ...authForm, password: e.target.value })
                }
                className="h-11 px-3 rounded-xl border border-stone-200 bg-stone-50/80 text-sm focus:bg-white focus:border-burgundy focus:outline-none"
              />

              <select
                value={authForm.gender}
                onChange={(e) =>
                  setAuthForm({ ...authForm, gender: e.target.value })
                }
                className="h-11 px-3 rounded-xl border border-stone-200 bg-stone-50/80 text-sm focus:bg-white focus:border-burgundy focus:outline-none"
              >
                <option value="Bride">Bride</option>
                <option value="Groom">Groom</option>
              </select>

              <select
                value={authForm.profile_created_by}
                onChange={(e) =>
                  setAuthForm({
                    ...authForm,
                    profile_created_by: e.target.value,
                  })
                }
                className="h-11 px-3 rounded-xl border border-stone-200 bg-stone-50/80 text-sm focus:bg-white focus:border-burgundy focus:outline-none"
              >
                <option value="Self">Created By: Self</option>
                <option value="Parent">Created By: Parent</option>
                <option value="Sibling">Created By: Sibling</option>
                <option value="Guardian">Created By: Guardian</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-burgundy hover:bg-burgundy-dark text-white font-semibold text-sm shadow-md transition disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? "Creating Account..." : "Register & Send OTP"}
            </button>
          </form>
        )}

        {/* OTP Verification Form */}
        {tab === "register" && otpPending && (
          <form
            onSubmit={handleVerifyOtp}
            className="bg-white/95 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl p-6 sm:p-8 space-y-5"
          >
            <h2 className="font-serif-display text-2xl font-bold text-burgundy">
              Verify Mobile Number
            </h2>

            <p className="text-sm text-stone-600">
              Enter the six-digit OTP sent to {authForm.mobile_number}.
            </p>

            <input
              required
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              minLength={6}
              placeholder="Enter 6-digit OTP"
              value={otp}
              onChange={(e) =>
                setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              className="w-full h-11 px-3 rounded-xl border border-stone-200 bg-stone-50/80 text-sm tracking-[0.3em] focus:bg-white focus:border-burgundy focus:outline-none"
            />

            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="w-full py-3 rounded-xl bg-burgundy hover:bg-burgundy-dark text-white font-semibold text-sm shadow-md transition disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? "Verifying..." : "Verify & Continue to Profile Wizard"}
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setOtpPending(false);
                setOtp("");
                setMsg("");
              }}
              className="w-full text-sm text-burgundy hover:underline disabled:opacity-50"
            >
              Back to Registration
            </button>
          </form>
        )}

        {/* Login Form */}
        {tab === "login" && (
          <form
            onSubmit={handleLogin}
            className="bg-white/95 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl p-6 sm:p-8 space-y-5"
          >
            <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-burgundy">
              Member Sign In
            </h1>

            <input
              required
              type="email"
              placeholder="Email Address"
              value={authForm.email}
              onChange={(e) =>
                setAuthForm({ ...authForm, email: e.target.value })
              }
              className="w-full h-11 px-3 rounded-xl border border-stone-200 bg-stone-50/80 text-sm focus:bg-white focus:border-burgundy focus:outline-none"
            />

            <input
              required
              type="password"
              placeholder="Password"
              value={authForm.password}
              onChange={(e) =>
                setAuthForm({ ...authForm, password: e.target.value })
              }
              className="w-full h-11 px-3 rounded-xl border border-stone-200 bg-stone-50/80 text-sm focus:bg-white focus:border-burgundy focus:outline-none"
            />

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-burgundy hover:bg-burgundy-dark text-white font-semibold text-sm shadow-md transition disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? "Signing In..." : "Sign In"}
            </button>
          </form>
        )}

        {/* Matrimonial Profile Wizard */}
        {tab === "wizard" && (
          <form
            onSubmit={handleSubmitProfile}
            className="bg-white/95 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl p-6 sm:p-8 space-y-6"
          >
            <div className="flex items-center justify-between">
              <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-burgundy">
                Matrimonial Profile Wizard
              </h1>

              <span className="text-xs font-semibold text-stone-500">
                Step {step} of 4
              </span>
            </div>

            {/* Step 1 */}
            {step === 1 && (
              <div className="grid sm:grid-cols-2 gap-4">
                <input
                  required
                  placeholder="Display Name"
                  value={wizard.full_name}
                  onChange={(e) =>
                    setWizard({ ...wizard, full_name: e.target.value })
                  }
                  className="h-11 px-3 rounded-xl border border-stone-200 bg-stone-50/80 text-sm focus:bg-white focus:border-burgundy focus:outline-none"
                />

                <input
                  required
                  type="number"
                  min={18}
                  max={70}
                  placeholder="Age"
                  value={wizard.age}
                  onChange={(e) =>
                    setWizard({ ...wizard, age: Number(e.target.value) })
                  }
                  className="h-11 px-3 rounded-xl border border-stone-200 bg-stone-50/80 text-sm focus:bg-white focus:border-burgundy focus:outline-none"
                />

                <input
                  placeholder="Mother Tongue"
                  value={wizard.mother_tongue}
                  onChange={(e) =>
                    setWizard({ ...wizard, mother_tongue: e.target.value })
                  }
                  className="h-11 px-3 rounded-xl border border-stone-200 bg-stone-50/80 text-sm focus:bg-white focus:border-burgundy focus:outline-none"
                />

                <input
                  placeholder="Community"
                  value={wizard.community}
                  onChange={(e) =>
                    setWizard({ ...wizard, community: e.target.value })
                  }
                  className="h-11 px-3 rounded-xl border border-stone-200 bg-stone-50/80 text-sm focus:bg-white focus:border-burgundy focus:outline-none"
                />
              </div>
            )}

            {/* Step 2 */}
            {step === 2 && (
              <div className="grid sm:grid-cols-2 gap-4">
                <input
                  placeholder="Highest Education"
                  value={wizard.education}
                  onChange={(e) =>
                    setWizard({ ...wizard, education: e.target.value })
                  }
                  className="h-11 px-3 rounded-xl border border-stone-200 bg-stone-50/80 text-sm focus:bg-white focus:border-burgundy focus:outline-none"
                />

                <input
                  placeholder="College / University"
                  value={wizard.college}
                  onChange={(e) =>
                    setWizard({ ...wizard, college: e.target.value })
                  }
                  className="h-11 px-3 rounded-xl border border-stone-200 bg-stone-50/80 text-sm focus:bg-white focus:border-burgundy focus:outline-none"
                />

                <input
                  placeholder="Occupation"
                  value={wizard.occupation}
                  onChange={(e) =>
                    setWizard({ ...wizard, occupation: e.target.value })
                  }
                  className="h-11 px-3 rounded-xl border border-stone-200 bg-stone-50/80 text-sm focus:bg-white focus:border-burgundy focus:outline-none"
                />

                <input
                  placeholder="Work Location"
                  value={wizard.work_location}
                  onChange={(e) =>
                    setWizard({ ...wizard, work_location: e.target.value })
                  }
                  className="h-11 px-3 rounded-xl border border-stone-200 bg-stone-50/80 text-sm focus:bg-white focus:border-burgundy focus:outline-none"
                />
              </div>
            )}

            {/* Step 3 */}
            {step === 3 && (
              <div className="grid sm:grid-cols-2 gap-4">
                <input
                  placeholder="Father's Occupation"
                  value={wizard.father_occ}
                  onChange={(e) =>
                    setWizard({ ...wizard, father_occ: e.target.value })
                  }
                  className="h-11 px-3 rounded-xl border border-stone-200 bg-stone-50/80 text-sm focus:bg-white focus:border-burgundy focus:outline-none"
                />

                <input
                  placeholder="Mother's Occupation"
                  value={wizard.mother_occ}
                  onChange={(e) =>
                    setWizard({ ...wizard, mother_occ: e.target.value })
                  }
                  className="h-11 px-3 rounded-xl border border-stone-200 bg-stone-50/80 text-sm focus:bg-white focus:border-burgundy focus:outline-none"
                />

                <input
                  placeholder="Native Place"
                  value={wizard.native_place}
                  onChange={(e) =>
                    setWizard({ ...wizard, native_place: e.target.value })
                  }
                  className="h-11 px-3 rounded-xl border border-stone-200 bg-stone-50/80 text-sm focus:bg-white focus:border-burgundy focus:outline-none"
                />

                <select
                  value={wizard.family_values}
                  onChange={(e) =>
                    setWizard({ ...wizard, family_values: e.target.value })
                  }
                  className="h-11 px-3 rounded-xl border border-stone-200 bg-stone-50/80 text-sm focus:bg-white focus:border-burgundy focus:outline-none"
                >
                  <option value="Traditional">Traditional</option>
                  <option value="Moderate">Moderate</option>
                  <option value="Liberal">Liberal</option>
                </select>
              </div>
            )}

            {/* Step 4 */}
            {step === 4 && (
              <div className="grid sm:grid-cols-2 gap-4">
                <input
                  placeholder="Rasi"
                  value={wizard.rasi}
                  onChange={(e) =>
                    setWizard({ ...wizard, rasi: e.target.value })
                  }
                  className="h-11 px-3 rounded-xl border border-stone-200 bg-stone-50/80 text-sm focus:bg-white focus:border-burgundy focus:outline-none"
                />

                <input
                  placeholder="Nakshatra"
                  value={wizard.nakshatra}
                  onChange={(e) =>
                    setWizard({ ...wizard, nakshatra: e.target.value })
                  }
                  className="h-11 px-3 rounded-xl border border-stone-200 bg-stone-50/80 text-sm focus:bg-white focus:border-burgundy focus:outline-none"
                />

                <input
                  placeholder="Preferred Location"
                  value={wizard.pref_location}
                  onChange={(e) =>
                    setWizard({ ...wizard, pref_location: e.target.value })
                  }
                  className="h-11 px-3 rounded-xl border border-stone-200 bg-stone-50/80 text-sm focus:bg-white focus:border-burgundy focus:outline-none"
                />

                <textarea
                  rows={3}
                  placeholder="Partner Expectations"
                  value={wizard.pref_expectations}
                  onChange={(e) =>
                    setWizard({
                      ...wizard,
                      pref_expectations: e.target.value,
                    })
                  }
                  className="sm:col-span-2 p-3 rounded-xl border border-stone-300 text-sm"
                />
              </div>
            )}

            {/* Wizard Navigation */}
            <div className="flex justify-between pt-2">
              <button
                type="button"
                disabled={step === 1 || loading}
                onClick={() => setStep((s) => Math.max(1, s - 1))}
                className="px-4 py-2 rounded-xl border border-stone-300 text-sm font-medium disabled:opacity-40"
              >
                Previous
              </button>

              {step < 4 ? (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => setStep((s) => Math.min(4, s + 1))}
                  className="px-5 py-2 rounded-xl bg-burgundy text-white text-sm font-semibold disabled:opacity-50"
                >
                  Next Step
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 rounded-xl bg-burgundy text-white text-sm font-semibold disabled:opacity-50"
                >
                  {loading ? "Submitting..." : "Submit for Admin Approval"}
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
