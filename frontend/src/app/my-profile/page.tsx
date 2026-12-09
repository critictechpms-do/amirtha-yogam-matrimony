
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getAccessToken,
  clearTokens,
  getMe,
  getMyProfile,
  type ProfileFull,
} from "@/lib/api";

type User = {
  full_name: string;
  email: string;
  mobile_number: string;
  gender: string;
};

function Detail({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
}) {
  return (
    <div className="rounded-xl border border-stone-100 bg-[#faf8f5] p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
        {label}
      </p>
      <p className="mt-2 break-words text-sm font-semibold text-stone-800">
        {value === null || value === undefined || value === ""
          ? "—"
          : value}
      </p>
    </div>
  );
}

export default function MyProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ProfileFull | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProfile() {
      if (!getAccessToken()) {
        router.replace("/register");
        return;
      }

      try {
        const [userData, profileData] = await Promise.all([
          getMe(),
          getMyProfile(),
        ]);

        setUser(userData);
        setProfile(profileData.profile);
      } catch (err) {
        clearTokens();
        router.replace("/register");
      } finally {
        setLoading(false);
      }
    }

    void loadProfile();
  }, [router]);

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#faf8f5]">
        <p className="font-medium text-stone-600">
          Loading your saved profile...
        </p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-[#faf8f5] p-8 text-center">
        <p className="text-rose-700">{error}</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#faf8f5] px-4 py-10">
      <div className="mx-auto max-w-5xl space-y-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-burgundy">
              Amirtha Yogam Matrimony
            </p>
            <h1 className="mt-2 font-serif text-3xl font-bold text-burgundy">
              My Profile
            </h1>
            <p className="mt-2 text-sm text-stone-500">
              Your saved registration and matrimonial profile details.
            </p>
          </div>

          <button
            onClick={() => router.push("/dashboard")}
            className="rounded-xl bg-burgundy px-5 py-3 text-sm font-semibold text-white"
          >
            Back to Dashboard
          </button>
        </div>

        <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="font-serif text-xl font-bold text-burgundy">
            Account Information
          </h2>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Detail label="Full Name" value={user?.full_name} />
            <Detail label="Email Address" value={user?.email} />
            <Detail label="Mobile Number" value={user?.mobile_number} />
            <Detail label="Profile For" value={user?.gender} />
          </div>
        </section>

        {profile ? (
          <>
            <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-serif text-xl font-bold text-burgundy">
                    Matrimonial Profile
                  </h2>
                  <p className="mt-2 text-sm text-stone-500">
                    Profile ID: {profile.profile_code}
                  </p>
                </div>

                <span className="rounded-full bg-amber-50 px-4 py-2 text-xs font-bold text-amber-800">
                  {profile.status}
                </span>
              </div>

              {profile.primary_photo_url && (
                <div className="mt-5">
                  <img
                    src={profile.primary_photo_url}
                    alt="Primary profile"
                    className="h-40 w-40 rounded-2xl border border-stone-200 object-cover"
                  />
                </div>
              )}

              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Detail label="Display Name" value={profile.display_name} />
                <Detail label="Gender" value={profile.gender} />
                <Detail label="Age" value={profile.age} />
                <Detail label="Height (cm)" value={profile.height_cm} />
                <Detail label="Marital Status" value={profile.marital_status} />
                <Detail label="Mother Tongue" value={profile.mother_tongue} />
                <Detail label="Religion" value={profile.religion} />
                <Detail label="Community" value={profile.community} />
                <Detail label="Location" value={profile.location} />
              </div>
            </section>

            <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <h2 className="font-serif text-xl font-bold text-burgundy">
                Education & Career
              </h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Detail label="Education" value={profile.education} />
                <Detail label="College / University" value={profile.college} />
                <Detail label="Occupation" value={profile.occupation} />
                <Detail label="Annual Income" value={profile.income} />
                <Detail label="Work Location" value={profile.work_location} />
              </div>
            </section>

            <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <h2 className="font-serif text-xl font-bold text-burgundy">
                Family Information
              </h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Detail label="Father's Occupation" value={profile.father_occ} />
                <Detail label="Mother's Occupation" value={profile.mother_occ} />
                <Detail label="Family Type" value={profile.family_type} />
                <Detail label="Family Values" value={profile.family_values} />
                <Detail label="Native Place" value={profile.native_place} />
              </div>
            </section>

            <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <h2 className="font-serif text-xl font-bold text-burgundy">
                Horoscope & Partner Preferences
              </h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Detail label="Rasi" value={profile.rasi} />
                <Detail label="Nakshatra" value={profile.nakshatra} />
                <Detail label="Lagnam" value={profile.lagnam} />
                <Detail label="Gothram" value={profile.gothram} />
                <Detail
                  label="Preferred Location"
                  value={profile.preferred_location}
                />
                <Detail label="Expectations" value={profile.expectations} />
              </div>
            </section>
          </>
        ) : (
          <section className="rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm">
            <h2 className="font-serif text-xl font-bold text-burgundy">
              Your matrimonial profile is not completed yet
            </h2>
            <p className="mt-2 text-sm text-stone-500">
              Your account is registered, but the Profile Wizard details have
              not been saved yet.
            </p>
            <button
              onClick={() => router.push("/register?tab=wizard")}
              className="mt-5 rounded-xl bg-burgundy px-6 py-3 text-sm font-semibold text-white"
            >
              Complete Profile
            </button>
          </section>
        )}
      </div>
    </main>
  );
}
