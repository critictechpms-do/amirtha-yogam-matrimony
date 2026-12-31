
"use client";

import { useEffect, useState } from "react";
import {
  expressInterest,
  getMyProfile,
  listProfiles,
  ProfileFull,
  ProfileSummary,
  toggleShortlist,
  unlockProfile,
} from "@/lib/api";

export default function ProfilesPage() {
  const [profiles, setProfiles] = useState<ProfileSummary[]>([]);
  const [gender, setGender] = useState("All");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<ProfileFull | null>(null);
  const [myProfileCode, setMyProfileCode] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [openingCode, setOpeningCode] = useState("");
  const [actionCode, setActionCode] = useState("");

  // Load the signed-in user's own profile.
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
        // Browsing remains available if the user has no profile.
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

      const res = await listProfiles(params);
      setProfiles(res.results || []);
    } catch (err) {
      setMsg(
        err instanceof Error
          ? err.message
          : "Could not load profiles."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [gender]);

  // Close the profile dialog with Escape.
  useEffect(() => {
    if (!selected) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSelected(null);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selected]);

  async function handleOpenProfile(code: string) {
    try {
      setOpeningCode(code);
      setMsg("");

      const full = await unlockProfile(code);

      setSelected(full);
      setMsg(`Profile ${code} opened successfully.`);
    } catch (err) {
      setMsg(
        err instanceof Error
          ? err.message
          : "Could not open profile. Please sign in and try again."
      );
    } finally {
      setOpeningCode("");
    }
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
        err instanceof Error
          ? err.message
          : "Sign in to express interest."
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

      const res = await toggleShortlist(code);

      setMsg(
        res.shortlisted
          ? `${code} added to shortlist.`
          : `${code} removed from shortlist.`
      );
    } catch (err) {
      setMsg(
        err instanceof Error
          ? err.message
          : "Sign in to shortlist profiles."
      );
    } finally {
      setActionCode("");
    }
  }

  function closeProfile() {
    setSelected(null);
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6">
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
            onChange={(e) => setGender(e.target.value)}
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
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void load();
            }}
            className="h-10 rounded-xl border border-stone-300 px-3 text-sm"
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
          No approved profiles found yet. Create a profile in Register and approve it in Admin.
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {profiles.map((p) => {
            const isOwnProfile =
              Boolean(myProfileCode) &&
              p.profile_code === myProfileCode;

            return (
              <div
                key={p.profile_code}
                className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="relative h-64 w-full overflow-hidden bg-gradient-to-br from-[#f4e8df] to-[#ead7c8]">
                  {p.primary_photo_url ? (
                    <img
                      src={p.primary_photo_url}
                      alt={`${p.display_name} profile`}
                      className="h-full w-full object-cover object-center"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center text-[#8b6470]">
                      <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-white/80 bg-white/50 font-serif text-4xl font-bold">
                        {p.display_name?.charAt(0)?.toUpperCase() || "A"}
                      </div>

                      <span className="mt-3 text-xs font-medium">
                        Photo not available
                      </span>
                    </div>
                  )}

                  {p.is_verified && (
                    <span className="absolute right-3 top-3 rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white shadow">
                      ✓ Verified
                    </span>
                  )}
                </div>

                <div className="space-y-4 p-5">
                  <div>
                    <span className="font-mono text-xs text-stone-500">
                      {p.profile_code}
                    </span>

                    <h2 className="mt-1 font-serif text-xl font-bold text-charcoal">
                      {p.display_name}
                    </h2>

                    <p className="mt-1 text-sm text-stone-600">
                      {p.age} yrs · {p.mother_tongue} · {p.location}
                    </p>

                    <p className="mt-2 text-xs text-stone-500">
                      {p.gender} · {p.marital_status}
                    </p>

                    {isOwnProfile && (
                      <span className="mt-2 inline-block rounded-full bg-stone-100 px-3 py-1 text-xs font-medium text-stone-600">
                        Your profile
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 border-t border-stone-100 pt-3">
                    <button
                      onClick={() => void handleOpenProfile(p.profile_code)}
                      disabled={openingCode === p.profile_code}
                      className="flex-1 rounded-xl bg-burgundy py-2.5 text-xs font-semibold text-white transition hover:bg-burgundy-dark disabled:opacity-60"
                    >
                      {openingCode === p.profile_code
                        ? "Opening..."
                        : "View Full Profile"}
                    </button>

                    <button
                      onClick={() => void handleInterest(p.profile_code)}
                      disabled={
                        isOwnProfile ||
                        actionCode === p.profile_code
                      }
                      className="rounded-xl border border-burgundy px-3 py-2 text-xs font-semibold text-burgundy disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Interest
                    </button>

                    <button
                      onClick={() => void handleShortlist(p.profile_code)}
                      disabled={
                        isOwnProfile ||
                        actionCode === p.profile_code
                      }
                      className="rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-700 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Shortlist
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4"
          onClick={closeProfile}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-dialog-title"
            className="my-auto max-h-[90vh] w-full max-w-2xl space-y-5 overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-mono text-stone-500">
                  {selected.profile_code}
                </p>

                <h3
                  id="profile-dialog-title"
                  className="font-serif text-2xl font-bold text-burgundy"
                >
                  {selected.display_name}
                </h3>
              </div>

              <button
                onClick={closeProfile}
                aria-label="Close profile details"
                className="rounded-lg px-3 py-2 text-sm text-stone-500 hover:bg-stone-100 hover:text-charcoal"
              >
                Close ✕
              </button>
            </div>

            {selected.primary_photo_url && (
              <div className="overflow-hidden rounded-xl bg-stone-100">
                <img
                  src={selected.primary_photo_url}
                  alt={`${selected.display_name} profile`}
                  className="max-h-[420px] w-full object-contain"
                />
              </div>
            )}

            {selected.photos && selected.photos.length > 1 && (
              <div>
                <h4 className="mb-3 text-sm font-semibold text-stone-700">
                  More Photos
                </h4>

                <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                  {selected.photos.map((photo) => (
                    <img
                      key={photo.id}
                      src={photo.image_url}
                      alt={`${selected.display_name} additional photo`}
                      className="h-28 w-full rounded-lg bg-stone-100 object-cover"
                      loading="lazy"
                    />
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <strong>Age:</strong> {selected.age ?? "—"}
              </div>

              <div>
                <strong>Date of Birth:</strong>{" "}
                {selected.date_of_birth || "—"}
              </div>

              <div>
                <strong>Gender:</strong> {selected.gender || "—"}
              </div>

              <div>
                <strong>Height:</strong>{" "}
                {selected.height_cm
                  ? `${selected.height_cm} cm`
                  : "—"}
              </div>

              <div>
                <strong>Location:</strong> {selected.location || "—"}
              </div>

              <div>
                <strong>Marital Status:</strong>{" "}
                {selected.marital_status || "—"}
              </div>

              <div>
                <strong>Mother Tongue:</strong>{" "}
                {selected.mother_tongue || "—"}
              </div>

              <div>
                <strong>Religion:</strong> {selected.religion || "—"}
              </div>

              <div>
                <strong>Community:</strong> {selected.community || "—"}
              </div>

              <div>
                <strong>Education:</strong> {selected.education || "—"}
              </div>

              <div>
                <strong>College:</strong> {selected.college || "—"}
              </div>

              <div>
                <strong>Occupation:</strong> {selected.occupation || "—"}
              </div>

              <div>
                <strong>Income:</strong> {selected.income || "—"}
              </div>

              <div>
                <strong>Work Location:</strong>{" "}
                {selected.work_location || "—"}
              </div>

              <div>
                <strong>Rasi:</strong> {selected.rasi || "—"}
              </div>

              <div>
                <strong>Nakshatra:</strong>{" "}
                {selected.nakshatra || "—"}
              </div>

              <div>
                <strong>Lagnam:</strong> {selected.lagnam || "—"}
              </div>

              <div>
                <strong>Gothram:</strong> {selected.gothram || "—"}
              </div>

              <div>
                <strong>Birth Time:</strong>{" "}
                {selected.birth_time || "—"}
              </div>

              <div>
                <strong>Birth Place:</strong>{" "}
                {selected.birth_place || "—"}
              </div>

              <div>
                <strong>Family Type:</strong>{" "}
                {selected.family_type || "—"}
              </div>

              <div>
                <strong>Native Place:</strong>{" "}
                {selected.native_place || "—"}
              </div>
            </div>

            {selected.expectations && (
              <p className="rounded-xl bg-ivory p-3 text-sm text-stone-600">
                <strong>Expectations:</strong>{" "}
                {selected.expectations}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
