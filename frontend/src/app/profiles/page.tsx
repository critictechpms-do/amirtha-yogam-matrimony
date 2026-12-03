"use client";

import { useEffect, useState } from "react";
import {
  expressInterest,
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
  const [msg, setMsg] = useState("");

  async function load() {
    try {
      const params: Record<string, string> = {};
      if (gender !== "All") params.gender = gender;
      if (query.trim()) params.q = query.trim();
      const res = await listProfiles(params);
      setProfiles(res.results || []);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Could not load profiles.");
    }
  }

  useEffect(() => {
    load();
  }, [gender]);

  async function handleUnlock(code: string) {
    try {
      const full = await unlockProfile(code);
      setSelected(full);
      setMsg(
        full.remaining_views !== null && full.remaining_views !== undefined
          ? `Profile ${code} unlocked! Remaining quota: ${full.remaining_views}`
          : `Profile ${code} opened.`
      );
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Sign in with an active plan to unlock.");
    }
  }

  async function handleInterest(code: string) {
    try {
      await expressInterest(code);
      setMsg(`Interest sent to ${code}.`);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Sign in to express interest.");
    }
  }

  async function handleShortlist(code: string) {
    try {
      const res = await toggleShortlist(code);
      setMsg(res.shortlisted ? `${code} added to shortlist.` : `${code} removed from shortlist.`);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Sign in to shortlist profiles.");
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-burgundy">Browse Approved Profiles</h1>
          <p className="text-sm text-stone-600">Verified Tamil &amp; Indian matrimonial profiles.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <select
            value={gender}
            onChange={(e) => setGender(e.target.value)}
            className="h-10 px-3 rounded-xl border border-stone-300 bg-white text-sm"
          >
            <option value="All">All Genders</option>
            <option value="Bride">Brides</option>
            <option value="Groom">Grooms</option>
          </select>
          <input
            placeholder="Search ID or name..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-10 px-3 rounded-xl border border-stone-300 bg-white text-sm"
          />
          <button
            onClick={load}
            className="px-4 h-10 rounded-xl bg-burgundy text-white text-sm font-semibold"
          >
            Search
          </button>
        </div>
      </div>

      {msg && (
        <div className="p-4 rounded-xl bg-gold-light border border-gold/40 text-sm font-medium text-charcoal">
          {msg}
        </div>
      )}

      {profiles.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center text-stone-500 text-sm">
          No approved profiles found yet. Create a profile in Register and approve it in Admin.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {profiles.map((p) => (
            <div key={p.profile_code} className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-mono text-stone-500">{p.profile_code}</span>
                  <h2 className="font-serif text-xl font-bold text-charcoal">{p.display_name}</h2>
                  <p className="text-sm text-stone-600">
                    {p.age} yrs · {p.mother_tongue} · {p.location}
                  </p>
                </div>
                {p.is_verified && (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                    Verified
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  onClick={() => handleUnlock(p.profile_code)}
                  className="flex-1 py-2 rounded-xl bg-burgundy text-white text-xs font-semibold hover:bg-burgundy-dark transition"
                >
                  Unlock Full Profile
                </button>
                <button
                  onClick={() => handleInterest(p.profile_code)}
                  className="px-3 py-2 rounded-xl border border-burgundy text-burgundy text-xs font-semibold"
                >
                  Interest
                </button>
                <button
                  onClick={() => handleShortlist(p.profile_code)}
                  className="px-3 py-2 rounded-xl border border-stone-300 text-stone-700 text-xs font-semibold"
                >
                  Shortlist
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-2xl font-bold text-burgundy">
                {selected.display_name} ({selected.profile_code})
              </h3>
              <button onClick={() => setSelected(null)} className="text-sm text-stone-500 hover:text-charcoal">
                Close
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><strong>Age:</strong> {selected.age}</div>
              <div><strong>Location:</strong> {selected.location}</div>
              <div><strong>Education:</strong> {selected.education || "—"}</div>
              <div><strong>Occupation:</strong> {selected.occupation || "—"}</div>
              <div><strong>Rasi:</strong> {selected.rasi || "—"}</div>
              <div><strong>Nakshatra:</strong> {selected.nakshatra || "—"}</div>
              <div><strong>Family Type:</strong> {selected.family_type || "—"}</div>
              <div><strong>Native Place:</strong> {selected.native_place || "—"}</div>
            </div>
            {selected.expectations && (
              <p className="text-sm text-stone-600 bg-ivory p-3 rounded-xl">
                <strong>Expectations:</strong> {selected.expectations}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
