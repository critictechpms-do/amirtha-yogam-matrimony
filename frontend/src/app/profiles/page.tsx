"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  expressInterest,
  getMyProfile,
  listProfiles,
  ProfileSummary,
  toggleShortlist,
} from "@/lib/api";

export default function ProfilesPage() {
  const router = useRouter();

  const [profiles, setProfiles] = useState<ProfileSummary[]>([]);
  const [gender, setGender] = useState("All");
  const [query, setQuery] = useState("");
  const [myProfileCode, setMyProfileCode] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [actionCode, setActionCode] = useState("");

  useEffect(() => {
    let active = true;

    async function loadMyProfile() {
      try {
        const response = await getMyProfile();
        const profile = response?.profile ?? null;

        if (active && profile?.profile_code) {
          setMyProfileCode(profile.profile_code);
        }
      } catch {
        // Browsing remains available if the visitor has no profile.
      }
    }

    void loadMyProfile();

    return () => {
      active = false;
    };
  }, []);

  async function load() {
    try {
      setLoading(true);
      setMsg("");

      const params: Record<string, string> = {};
      if (gender !== "All") params.gender = gender;
      if (query.trim()) params.q = query.trim();

      const response = await listProfiles(params);
      setProfiles(response.results || []);
    } catch (err) {
      setMsg(
        err instanceof Error ? err.message : "Could not load profiles."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // Search is also triggered explicitly by the Search button / Enter key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gender]);

  function handleMoreDetails(profileCode: string) {
    router.push(
      `/subscription?profile=${encodeURIComponent(profileCode)}`
    );
  }

  async function handleInterest(code: string) {
    if (code === myProfileCode) {
      setMsg("You cannot express interest in your own profile.");
      return;
    }

    try {
      setActionCode(code);
      setMsg("");
      await expressInterest(code);
      setMsg(`Interest sent to ${code}.`);
    } catch (err) {
      setMsg(
        err instanceof Error ? err.message : "Sign in to express interest."
      );
    } finally {
      setActionCode("");
    }
  }

  async function handleShortlist(code: string) {
    if (code === myProfileCode) {
      setMsg("You cannot shortlist your own profile.");
      return;
    }

    try {
      setActionCode(code);
      setMsg("");
      const response = await toggleShortlist(code);

      setMsg(
        response.shortlisted
          ? `${code} added to shortlist.`
          : `${code} removed from shortlist.`
      );
    } catch (err) {
      setMsg(
        err instanceof Error ? err.message : "Sign in to shortlist profiles."
      );
    } finally {
      setActionCode("");
    }
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-burgundy">
            Browse Approved Profiles
          </h1>
          <p className="text-sm text-stone-600">
            Verified Tamil &amp; Indian matrimonial profiles.
            Browse approved profiles for free.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <select
            value={gender}
            onChange={(event) => setGender(event.target.value)}
            aria-label="Filter profiles by gender"
            className="h-10 rounded-xl border border-stone-300 bg-white px-3 text-sm"
          >
            <option value="All">All Genders</option>
            <option value="Bride">Brides</option>
            <option value="Groom">Grooms</option>
          </select>

          <input
            placeholder="Search ID or name..."
            aria-label="Search profiles by ID or name"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") void load();
            }}
            className="h-10 rounded-xl border border-stone-300 bg-white px-3 text-sm"
          />

          <button
            onClick={() => void load()}
            disabled={loading}
            className="h-10 rounded-xl bg-burgundy px-4 text-sm font-semibold text-white disabled:opacity-60"
          >
            {loading ? "Searching..." : "Search"}
          </button>
        </div>
      </div>

      {msg && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-gold/40 bg-gold-light p-4 text-sm font-medium text-charcoal"
        >
          {msg}
        </div>
      )}

      {loading && profiles.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
          Loading approved profiles...
        </div>
      ) : profiles.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
          No approved profiles found yet.
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {profiles.map((profile) => {
            const isOwnProfile =
              Boolean(myProfileCode) &&
              profile.profile_code === myProfileCode;

            return (
              <article
                key={profile.profile_code}
                className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="relative h-64 w-full overflow-hidden bg-gradient-to-br from-[#f4e8df] to-[#ead7c8]">
                  {profile.primary_photo_url ? (
                    <img
                      src={profile.primary_photo_url}
                      alt={`${profile.display_name} profile`}
                      className="h-full w-full object-cover object-center"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center text-[#8b6470]">
                      <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-white/80 bg-white/50 font-serif text-4xl font-bold">
                        {profile.display_name?.charAt(0)?.toUpperCase() || "A"}
                      </div>
                      <span className="mt-3 text-xs font-medium">
                        Photo not available
                      </span>
                    </div>
                  )}
                </div>

                <div className="space-y-4 p-5">
                  <div>
                    <h2 className="font-serif text-xl font-bold text-charcoal">
                      {profile.display_name}
                    </h2>
                    <p className="mt-1 text-sm text-stone-600">
                      {profile.age} years
                    </p>
                    {isOwnProfile && (
                      <span className="mt-2 inline-block rounded-full bg-stone-100 px-3 py-1 text-xs font-medium text-stone-600">
                        Your profile
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 border-t border-stone-100 pt-3">
                    <button
                      onClick={() => handleMoreDetails(profile.profile_code)}
                      className="flex-1 rounded-xl bg-burgundy py-2.5 text-xs font-semibold text-white transition hover:bg-burgundy-dark"
                    >
                      More Details
                    </button>

                    <button
                      onClick={() => void handleInterest(profile.profile_code)}
                      disabled={
                        isOwnProfile || actionCode === profile.profile_code
                      }
                      className="rounded-xl border border-burgundy px-3 py-2 text-xs font-semibold text-burgundy disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Interest
                    </button>

                    <button
                      onClick={() => void handleShortlist(profile.profile_code)}
                      disabled={
                        isOwnProfile || actionCode === profile.profile_code
                      }
                      className="rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-700 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Shortlist
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
