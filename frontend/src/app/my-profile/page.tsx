
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import {
  getAccessToken,
  clearTokens,
  getMe,
  getMyProfile,
  createOrUpdateProfile,
  uploadProfilePhotos,
  type ProfileFull,
} from "@/lib/api";

type User = {
  full_name: string;
  email: string;
  mobile_number: string;
  gender: string;
};

type EditableProfile = ProfileFull & {
  state?: string;
  date_of_birth?: string | null;
  birth_time?: string;
  birth_place?: string;
};

function calculateAgeFromDateOfBirth(value: string): number | null {
  if (!value) return null;

  const dob = new Date(`${value}T00:00:00`);
  if (Number.isNaN(dob.getTime())) return null;

  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();

  const monthDifference = today.getMonth() - dob.getMonth();
  if (
    monthDifference < 0 ||
    (monthDifference === 0 && today.getDate() < dob.getDate())
  ) {
    age -= 1;
  }

  return age;
}

const OPTIONS: Record<string, string[]> = {
  gender: ["Male", "Female"],

  religion: [
    "Hindu",
    "Christian",
    "Muslim",
    "Jain",
    "Buddhist",
    "Other",
  ],

  community: [
    "Brahmin",
    "Chettiar",
    "Gounder",
    "Mudaliar",
    "Vanniyar",
    "Naidu",
    "Nadar",
    "Thevar",
    "Pillai",
    "Viswakarma",
    "Reddy",
    "Other",
  ],

  education: [
    "10th",
    "12th",
    "Diploma",
    "Bachelor's Degree",
    "Master's Degree",
    "PhD",
    "Engineering",
    "Medical",
    "Law",
    "Other",
  ],

  occupation: [
    "Software Engineer",
    "Doctor",
    "Engineer",
    "Teacher",
    "Government Employee",
    "Private Employee",
    "Business",
    "Self Employed",
    "Farmer",
    "Lawyer",
    "Accountant",
    "Other",
  ],

  income: [
    "Below ₹2 LPA",
    "₹2–5 LPA",
    "₹5–10 LPA",
    "₹10–20 LPA",
    "₹20–30 LPA",
    "₹30–50 LPA",
    "Above ₹50 LPA",
    "Not Disclosed",
  ],

  father_occ: [
    "Business",
    "Government Employee",
    "Private Employee",
    "Farmer",
    "Retired",
    "Self Employed",
    "Professional",
    "Other",
  ],

  mother_occ: [
    "Homemaker",
    "Government Employee",
    "Private Employee",
    "Business",
    "Teacher",
    "Retired",
    "Self Employed",
    "Other",
  ],

  rasi: [
    "Mesham",
    "Rishabam",
    "Mithunam",
    "Kadagam",
    "Simmam",
    "Kanni",
    "Thulam",
    "Viruchigam",
    "Dhanusu",
    "Magaram",
    "Kumbam",
    "Meenam",
  ],

  marital_status: [
    "Never Married",
    "Divorced",
    "Widowed",
    "Awaiting Divorce",
  ],

  state: [
    "Andhra Pradesh",
    "Arunachal Pradesh",
    "Assam",
    "Bihar",
    "Chhattisgarh",
    "Goa",
    "Gujarat",
    "Haryana",
    "Himachal Pradesh",
    "Jharkhand",
    "Karnataka",
    "Kerala",
    "Madhya Pradesh",
    "Maharashtra",
    "Manipur",
    "Meghalaya",
    "Mizoram",
    "Nagaland",
    "Odisha",
    "Punjab",
    "Rajasthan",
    "Sikkim",
    "Tamil Nadu",
    "Telangana",
    "Tripura",
    "Uttar Pradesh",
    "Uttarakhand",
    "West Bengal",
    "Delhi",
    "Puducherry",
    "Jammu and Kashmir",
    "Ladakh",
    "Other",
  ],

  native_place: [
    "Chennai",
    "Coimbatore",
    "Madurai",
    "Tiruchirappalli",
    "Salem",
    "Erode",
    "Tirunelveli",
    "Vellore",
    "Thanjavur",
    "Tiruppur",
    "Kanchipuram",
    "Dindigul",
    "Karur",
    "Namakkal",
    "Sivakasi",
    "Thoothukudi",
    "Nagercoil",
    "Cuddalore",
    "Villupuram",
    "Other",
  ],
};

const AGE_OPTIONS = Array.from(
  { length: 53 },
  (_, index) => String(index + 18)
);

function Detail({
  label,
  value,
  editing,
  onChange,
  options,
  type = "text",
}: {
  label: string;
  value?: string | number | null;
  editing: boolean;
  onChange: (value: string) => void;
  options?: string[];
  type?: string;
}) {
  const current = String(value ?? "");

  const [custom, setCustom] = useState(
    Boolean(options?.length) &&
      Boolean(current) &&
      !options?.includes(current)
  );

  return (
    <div className="rounded-xl border border-stone-100 bg-[#faf8f5] p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
        {label}
      </p>

      {editing ? (
        <div className="mt-2 space-y-2">
          {options ? (
            <>
              <select
                value={custom ? "__custom__" : current}
                onChange={(e) => {
                  const selected = e.target.value;

                  if (selected === "__custom__") {
                    setCustom(true);
                    onChange("");
                  } else {
                    setCustom(false);
                    onChange(selected);
                  }
                }}
                className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm text-stone-800"
              >
                <option value="">Select {label}</option>

                {options.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}

                <option value="__custom__">
                  Other / Enter manually
                </option>
              </select>

              {custom && (
                <input
                  value={current}
                  onChange={(e) => onChange(e.target.value)}
                  placeholder={`Enter ${label}`}
                  className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm"
                />
              )}
            </>
          ) : (
            <input
              type={type}
              value={current}
              onChange={(e) => onChange(e.target.value)}
              placeholder={`Enter ${label}`}
              className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm"
            />
          )}
        </div>
      ) : (
        <p className="mt-2 break-words text-sm font-semibold text-stone-800">
          {current || "—"}
        </p>
      )}
    </div>
  );
}

export default function MyProfilePage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);

  const [profile, setProfile] =
    useState<EditableProfile | null>(null);

  const [originalProfile, setOriginalProfile] =
    useState<EditableProfile | null>(null);

  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState("");

  useEffect(() => {
    let active = true;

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

        if (!active) return;

        setUser(userData);

        const saved = profileData.profile as EditableProfile | null;

        setProfile(saved);
        setOriginalProfile(saved ? { ...saved } : null);
      } catch (err) {
        console.error("PROFILE LOAD ERROR:", err);

        if (active) {
          clearTokens();
          router.replace("/register");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, [router]);

  function updateField(
    field: keyof EditableProfile,
    value: string
  ) {
    setProfile((previous) =>
      previous ? { ...previous, [field]: value } : previous
    );
  }

  function updateDateOfBirth(value: string) {
    const calculatedAge = calculateAgeFromDateOfBirth(value);

    setProfile((previous) =>
      previous
        ? {
            ...previous,
            date_of_birth: value,
            ...(calculatedAge !== null ? { age: calculatedAge } : {}),
          }
        : previous
    );

    setError("");
  }

  function clearPreview() {
    if (photoPreview) {
      URL.revokeObjectURL(photoPreview);
    }
    setPhotoPreview("");
  }

  function cancelEditing() {
    setProfile(
      originalProfile ? { ...originalProfile } : null
    );

    setPhotoFile(null);
    clearPreview();

    setEditing(false);
    setError("");
    setSuccess("");
  }

  function handlePhotoChange(file?: File) {
    if (!file) return;

    const allowed = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowed.includes(file.type)) {
      setError("Upload a JPG, PNG or WEBP photo.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Photo must be smaller than 5 MB.");
      return;
    }

    clearPreview();

    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));

    setError("");
  }

  async function saveProfile() {
    console.log("SAVE BUTTON CLICKED");

    if (!profile) {
      setError("Profile information is missing.");
      return;
    }

    if (saving) return;

    if (!profile.display_name.trim()) {
      setError("Display name is required.");
      return;
    }

    const calculatedAge = profile.date_of_birth
      ? calculateAgeFromDateOfBirth(profile.date_of_birth)
      : Number(profile.age);

    if (
      calculatedAge === null ||
      !Number.isFinite(Number(calculatedAge)) ||
      Number(calculatedAge) < 18 ||
      Number(calculatedAge) > 100
    ) {
      setError("Please enter a valid Date of Birth (18 years or older).");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const payload: Record<string, unknown> = {
        display_name: profile.display_name,
        gender: profile.gender,
        date_of_birth: profile.date_of_birth || null,
        age: Number(calculatedAge),
        height_cm: Number(profile.height_cm),
        marital_status: profile.marital_status,
        mother_tongue: profile.mother_tongue,
        religion: profile.religion,
        community: profile.community,
        location: profile.location,
        education: profile.education,
        college: profile.college,
        occupation: profile.occupation,
        income: profile.income,
        work_location: profile.work_location,
        father_occ: profile.father_occ,
        mother_occ: profile.mother_occ,
        family_type: profile.family_type,
        family_values: profile.family_values,
        native_place: profile.native_place,
        rasi: profile.rasi,
        nakshatra: profile.nakshatra,
        lagnam: profile.lagnam,
        gothram: profile.gothram,
        birth_time: profile.birth_time || "",
        birth_place: profile.birth_place || "",
        preferred_location: profile.preferred_location,
        expectations: profile.expectations,
      };

      console.log("Saving profile details...");

      await createOrUpdateProfile(payload);

      console.log("Profile details saved.");

      if (photoFile) {
        console.log("Uploading photo...");

        await uploadProfilePhotos([photoFile]);

        console.log("Photo upload completed.");
      }

      console.log("Reloading profile...");

      const response = await getMyProfile();

      if (!response.profile) {
        throw new Error("Unable to reload the saved profile.");
      }

      const updated = response.profile as EditableProfile;

      setProfile(updated);
      setOriginalProfile({ ...updated });

      setPhotoFile(null);
      clearPreview();

      setEditing(false);
      setSuccess("Your profile has been updated successfully.");

    } catch (err) {
      console.error("PROFILE SAVE ERROR:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to save your profile."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#faf8f5]">
        <p className="font-medium text-stone-600">
          Loading your saved profile...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#faf8f5] px-4 py-10">
      <div className="mx-auto max-w-5xl space-y-7">

        {/* HEADER */}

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

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="rounded-xl border border-stone-200 bg-white px-5 py-3 text-sm font-semibold text-burgundy"
            >
              Back to Dashboard
            </button>

            {profile && (
              <button
                type="button"
                onClick={() =>
                  editing ? cancelEditing() : setEditing(true)
                }
                className="rounded-xl bg-burgundy px-5 py-3 text-sm font-semibold text-white"
              >
                {editing ? "Cancel Editing" : "✎ Edit Profile"}
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {success}
          </div>
        )}

        {/* ACCOUNT INFORMATION */}

        <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="font-serif text-xl font-bold text-burgundy">
            Account Information
          </h2>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-[#faf8f5] p-4">
              <p className="text-xs font-semibold uppercase text-stone-500">
                Full Name
              </p>
              <p className="mt-2 text-sm font-semibold text-stone-800">
                {user?.full_name || "—"}
              </p>
            </div>

            <div className="rounded-xl bg-[#faf8f5] p-4">
              <p className="text-xs font-semibold uppercase text-stone-500">
                Email Address
              </p>
              <p className="mt-2 break-words text-sm font-semibold text-stone-800">
                {user?.email || "—"}
              </p>
            </div>

            <div className="rounded-xl bg-[#faf8f5] p-4">
              <p className="text-xs font-semibold uppercase text-stone-500">
                Mobile Number
              </p>
              <p className="mt-2 text-sm font-semibold text-stone-800">
                {user?.mobile_number || "—"}
              </p>
            </div>

            <div className="rounded-xl bg-[#faf8f5] p-4">
              <p className="text-xs font-semibold uppercase text-stone-500">
                Profile For
              </p>
              <p className="mt-2 text-sm font-semibold text-stone-800">
                {user?.gender || "—"}
              </p>
            </div>
          </div>
        </section>

        {profile ? (
          <>
            {/* MATRIMONIAL PROFILE */}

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

              {/* PHOTO */}

              <div className="mt-5">
                <p className="mb-3 text-xs font-bold uppercase text-stone-500">
                  Primary Profile Photo
                </p>

                {photoPreview || profile.primary_photo_url ? (
                  <img
                    src={photoPreview || profile.primary_photo_url || ""}
                    alt="Primary profile"
                    className="h-40 w-40 rounded-2xl border border-stone-200 object-cover"
                  />
                ) : (
                  <div className="flex h-40 w-40 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-stone-300 bg-[#faf8f5] text-stone-400">
                    <span className="text-4xl">👤</span>
                    <span className="mt-2 text-xs">
                      No photo uploaded
                    </span>
                  </div>
                )}

                {editing && (
                  <div className="mt-4">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-burgundy px-5 py-3 text-sm font-semibold text-white">
                      📷 Upload / Change Photo

                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) =>
                          handlePhotoChange(e.target.files?.[0])
                        }
                      />
                    </label>

                    <p className="mt-2 text-xs text-stone-500">
                      JPG, PNG or WEBP. Maximum 5 MB.
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Detail
                  label="Display Name"
                  value={profile.display_name}
                  editing={editing}
                  onChange={(v) => updateField("display_name", v)}
                />

                <Detail
                  label="Gender"
                  value={profile.gender}
                  options={OPTIONS.gender}
                  editing={editing}
                  onChange={(v) => updateField("gender", v)}
                />

                <Detail
                  label="Date of Birth"
                  value={profile.date_of_birth || ""}
                  editing={editing}
                  onChange={updateDateOfBirth}
                  type="date"
                />

                <Detail
                  label="Age"
                  value={profile.age}
                  options={profile.date_of_birth ? undefined : AGE_OPTIONS}
                  editing={editing && !profile.date_of_birth}
                  onChange={(v) => updateField("age", v)}
                  type="number"
                />

                <Detail
                  label="Height (cm)"
                  value={profile.height_cm}
                  editing={editing}
                  onChange={(v) => updateField("height_cm", v)}
                  type="number"
                />

                <Detail
                  label="Marital Status"
                  value={profile.marital_status}
                  options={OPTIONS.marital_status}
                  editing={editing}
                  onChange={(v) => updateField("marital_status", v)}
                />

                <Detail
                  label="Mother Tongue"
                  value={profile.mother_tongue}
                  editing={editing}
                  onChange={(v) => updateField("mother_tongue", v)}
                />

                <Detail
                  label="Religion"
                  value={profile.religion}
                  options={OPTIONS.religion}
                  editing={editing}
                  onChange={(v) => updateField("religion", v)}
                />

                <Detail
                  label="Community"
                  value={profile.community}
                  options={OPTIONS.community}
                  editing={editing}
                  onChange={(v) => updateField("community", v)}
                />

                <Detail
                  label="Location"
                  value={profile.location}
                  editing={editing}
                  onChange={(v) => updateField("location", v)}
                />

              </div>
            </section>

            {/* EDUCATION AND CAREER */}

            <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <h2 className="font-serif text-xl font-bold text-burgundy">
                Education & Career
              </h2>

              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Detail
                  label="Education"
                  value={profile.education}
                  options={OPTIONS.education}
                  editing={editing}
                  onChange={(v) => updateField("education", v)}
                />

                <Detail
                  label="College / University"
                  value={profile.college}
                  editing={editing}
                  onChange={(v) => updateField("college", v)}
                />

                <Detail
                  label="Occupation"
                  value={profile.occupation}
                  options={OPTIONS.occupation}
                  editing={editing}
                  onChange={(v) => updateField("occupation", v)}
                />

                <Detail
                  label="Annual Income"
                  value={profile.income}
                  options={OPTIONS.income}
                  editing={editing}
                  onChange={(v) => updateField("income", v)}
                />

                <Detail
                  label="Work Location"
                  value={profile.work_location}
                  editing={editing}
                  onChange={(v) => updateField("work_location", v)}
                />
              </div>
            </section>

            {/* FAMILY */}

            <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <h2 className="font-serif text-xl font-bold text-burgundy">
                Family Information
              </h2>

              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Detail
                  label="Father's Occupation"
                  value={profile.father_occ}
                  options={OPTIONS.father_occ}
                  editing={editing}
                  onChange={(v) => updateField("father_occ", v)}
                />

                <Detail
                  label="Mother's Occupation"
                  value={profile.mother_occ}
                  options={OPTIONS.mother_occ}
                  editing={editing}
                  onChange={(v) => updateField("mother_occ", v)}
                />

                <Detail
                  label="Family Type"
                  value={profile.family_type}
                  editing={editing}
                  onChange={(v) => updateField("family_type", v)}
                />

                <Detail
                  label="Family Values"
                  value={profile.family_values}
                  editing={editing}
                  onChange={(v) => updateField("family_values", v)}
                />

                <Detail
                  label="Native Place"
                  value={profile.native_place}
                  options={OPTIONS.native_place}
                  editing={editing}
                  onChange={(v) => updateField("native_place", v)}
                />
              </div>
            </section>

            {/* HOROSCOPE */}

            <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <h2 className="font-serif text-xl font-bold text-burgundy">
                Horoscope & Partner Preferences
              </h2>

              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Detail
                  label="Rasi"
                  value={profile.rasi}
                  options={OPTIONS.rasi}
                  editing={editing}
                  onChange={(v) => updateField("rasi", v)}
                />

                <Detail
                  label="Nakshatra"
                  value={profile.nakshatra}
                  editing={editing}
                  onChange={(v) => updateField("nakshatra", v)}
                />

                <Detail
                  label="Lagnam"
                  value={profile.lagnam}
                  editing={editing}
                  onChange={(v) => updateField("lagnam", v)}
                />

                <Detail
                  label="Gothram"
                  value={profile.gothram}
                  editing={editing}
                  onChange={(v) => updateField("gothram", v)}
                />

                <Detail
                  label="Birth Time"
                  value={profile.birth_time}
                  editing={editing}
                  onChange={(v) => updateField("birth_time", v)}
                  type="text"
                />

                <Detail
                  label="Birth Place"
                  value={profile.birth_place}
                  editing={editing}
                  onChange={(v) => updateField("birth_place", v)}
                />

                <Detail
                  label="Preferred Location"
                  value={profile.preferred_location}
                  editing={editing}
                  onChange={(v) => updateField("preferred_location", v)}
                />

                <Detail
                  label="Expectations"
                  value={profile.expectations}
                  editing={editing}
                  onChange={(v) => updateField("expectations", v)}
                />
              </div>
            </section>

            {/* SAVE BUTTON */}

            {editing && (
              <div className="flex flex-wrap justify-end gap-3 pb-5">
                <button
                  type="button"
                  onClick={cancelEditing}
                  disabled={saving}
                  className="rounded-xl border border-stone-200 bg-white px-6 py-3 text-sm font-semibold text-stone-700 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={() => {
                    console.log("SAVE BUTTON CLICKED");
                    void saveProfile();
                  }}
                  disabled={saving}
                  className="rounded-xl bg-burgundy px-6 py-3 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            )}
          </>
        ) : (
          <section className="rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm">
            <h2 className="font-serif text-xl font-bold text-burgundy">
              Your matrimonial profile is not completed yet
            </h2>

            <p className="mt-2 text-sm text-stone-500">
              Your account is registered, but your Profile Wizard details have not been saved yet.
            </p>

            <button
              type="button"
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
