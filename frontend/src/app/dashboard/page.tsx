
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  clearTokens,
  getMe,
  getMyProfile,
  getMySubscription,
  listInterests,
  logoutUser,
  respondInterest,
  getIDDocumentStatus,
  uploadIDDocument,
} from "@/lib/api";
import type { ProfileFull } from "@/lib/api";

type User = {
  full_name: string;
  email: string;
};

type Subscription = {
  payments?: Array<{
    id: number;
    plan: string;
    amount_inr: number;
    razorpay_order_id: string;
    status: string;
    created_at: string;
  }>;
};

type InterestData = {
  sent: Array<{
    profile_code: string;
    display_name: string;
    location: string;
    status: string;
    created_at: string;
  }>;
  received: Array<{
    id: number;
    sender_name: string;
    sender_email: string;
    status: string;
    created_at: string;
  }>;
};

type IDStatus = {
  uploaded: boolean;
  document_type: string;
  verification_status: string;
  rejection_reason: string;
  uploaded_at?: string | null;
  reviewed_at?: string | null;
};

function formatDate(value: string) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
}

function StatCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: string | number;
  detail: string;
}) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
        {label}
      </p>
      <p className="mt-3 font-serif text-2xl font-bold text-burgundy">
        {value}
      </p>
      <p className="mt-1 text-xs text-stone-500">{detail}</p>
    </div>
  );
}

function SectionTitle({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div>
      <h2 className="font-serif text-xl font-bold text-burgundy">
        {title}
      </h2>
      <p className="mt-1 text-sm text-stone-500">{subtitle}</p>
    </div>
  );
}

function DetailItem({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
}) {
  return (
    <div className="rounded-xl bg-[#faf8f5] p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">
        {label}
      </p>
      <p className="mt-1 break-words text-sm font-semibold text-stone-800">
        {value || "Not provided"}
      </p>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [sub, setSub] = useState<Subscription | null>(null);
  const [profile, setProfile] = useState<ProfileFull | null>(null);

  const [interests, setInterests] = useState<InterestData>({
    sent: [],
    received: [],
  });

  const [idStatus, setIdStatus] = useState<IDStatus>({
    uploaded: false,
    document_type: "",
    verification_status: "Not Submitted",
    rejection_reason: "",
  });

  const [idType, setIdType] = useState("");
  const [idFile, setIdFile] = useState<File | null>(null);
  const [idUploading, setIdUploading] = useState(false);
  const [idMessage, setIdMessage] = useState("");
  const [idError, setIdError] = useState("");

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [respondingId, setRespondingId] = useState<number | null>(null);

  // Load authenticated user's dashboard data
  const loadAll = useCallback(async () => {
    setLoading(true);
    setErr("");

    try {
      const me = await getMe();

      const [myProfile, interestData] = await Promise.all([
        getMyProfile(),
        listInterests(),
      ]);

      // Load ID verification status separately.
      // An ID status error should not prevent the rest of the dashboard loading.
      try {
        const identityStatus = await getIDDocumentStatus();

        setIdStatus({
          uploaded: identityStatus.uploaded,
          document_type: identityStatus.document_type || "",
          verification_status:
            identityStatus.verification_status || "Not Submitted",
          rejection_reason: identityStatus.rejection_reason || "",
          uploaded_at: identityStatus.uploaded_at,
          reviewed_at: identityStatus.reviewed_at,
        });
      } catch (identityError) {
        console.error(
          "Unable to load identity verification status:",
          identityError
        );
      }

      // Keep historical payment records available.
      try {
        const subscription = await getMySubscription();
        setSub(subscription);
      } catch {
        setSub(null);
      }

      setUser(me);
      setProfile(myProfile.profile);

      setInterests({
        sent: interestData.sent || [],
        received: interestData.received || [],
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to load your dashboard.";

      if (
        message.toLowerCase().includes("unauthorized") ||
        message.toLowerCase().includes("authentication") ||
        message.toLowerCase().includes("token")
      ) {
        clearTokens();
        router.replace("/register");
      }

      setErr(message);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  // Sign out
  function handleLogout() {
    logoutUser();
    router.replace("/register");
  }

  // Respond to received interests
  async function handleRespond(
    id: number,
    status: "Accepted" | "Declined"
  ) {
    setRespondingId(id);
    setActionError("");
    setActionSuccess("");

    try {
      await respondInterest(id, status);

      setActionSuccess(
        status === "Accepted"
          ? "Interest accepted successfully."
          : "Interest declined successfully."
      );

      await loadAll();
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Unable to update this interest. Please try again."
      );
    } finally {
      setRespondingId(null);
    }
  }

  // Upload identity document
  async function handleIDUpload() {
    setIdError("");
    setIdMessage("");

    if (!idType.trim()) {
      setIdError("Please enter your ID document type.");
      return;
    }

    if (!idFile) {
      setIdError("Please select your ID document.");
      return;
    }

    const allowedExtensions = ["pdf", "jpg", "jpeg", "png"];
    const extension = idFile.name.split(".").pop()?.toLowerCase();

    if (!extension || !allowedExtensions.includes(extension)) {
      setIdError("Only PDF, JPG, JPEG and PNG files are allowed.");
      return;
    }

    if (idFile.size > 5 * 1024 * 1024) {
      setIdError("Maximum document size is 5 MB.");
      return;
    }

    setIdUploading(true);

    try {
      const result = await uploadIDDocument(idType.trim(), idFile);

      setIdMessage(result.detail);
      setIdFile(null);
      setIdType("");

      const fileInput = document.getElementById(
        "identity-document-file"
      ) as HTMLInputElement | null;

      if (fileInput) {
        fileInput.value = "";
      }

      const identityStatus = await getIDDocumentStatus();

      setIdStatus({
        uploaded: identityStatus.uploaded,
        document_type: identityStatus.document_type || "",
        verification_status:
          identityStatus.verification_status || "Not Submitted",
        rejection_reason: identityStatus.rejection_reason || "",
        uploaded_at: identityStatus.uploaded_at,
        reviewed_at: identityStatus.reviewed_at,
      });
    } catch (error) {
      setIdError(
        error instanceof Error
          ? error.message
          : "Document upload failed. Please try again."
      );
    } finally {
      setIdUploading(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#faf8f5] px-4">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-stone-200 border-t-burgundy" />
          <p className="mt-4 font-medium text-stone-600">
            Preparing your dashboard...
          </p>
          <p className="mt-1 text-xs text-stone-400">
            Loading your account information
          </p>
        </div>
      </main>
    );
  }

  if (err) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#faf8f5] px-4 py-12">
        <div className="w-full max-w-lg rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-2xl">
            !
          </div>

          <h1 className="mt-5 font-serif text-2xl font-bold text-burgundy">
            Dashboard unavailable
          </h1>

          <p className="mt-3 text-sm text-stone-600">{err}</p>

          <button
            onClick={() => void loadAll()}
            className="mt-6 rounded-xl bg-burgundy px-6 py-3 text-sm font-semibold text-white transition hover:bg-burgundy-dark"
          >
            Try Again
          </button>

          <div>
            <Link
              href="/register"
              className="mt-4 inline-block text-sm font-semibold text-burgundy underline"
            >
              Sign In / Register
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const receivedCount = interests.received.length;

  const pendingCount = interests.received.filter(
    (item) => item.status === "Pending"
  ).length;

  const canUploadID =
    idStatus.verification_status !== "Pending" &&
    idStatus.verification_status !== "Approved";

  return (
    <main className="min-h-screen bg-[#faf8f5]">
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:py-10">

        {/* Welcome header */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#641c32] via-[#76263e] to-[#421323] p-6 text-white shadow-lg sm:p-9">
          <div className="relative z-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-100">
                Amirtha Yogam Matrimony
              </p>

              <h1 className="mt-3 font-serif text-3xl font-bold sm:text-4xl">
                Welcome, {user?.full_name || user?.email || "Member"}
              </h1>

              <p className="mt-2 text-sm text-rose-100">
                Your matrimonial journey starts here.
              </p>

              <p className="mt-4 text-xs text-rose-200">
                {user?.email}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/profiles"
                className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-burgundy transition hover:bg-rose-50"
              >
                Browse Profiles
              </Link>

              <Link
                href="/my-profile"
                className="rounded-xl border border-white/40 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                My Profile
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="rounded-xl border border-white/40 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Sign Out
              </button>
            </div>
          </div>

          <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-8 -top-16 h-56 w-56 rounded-full border border-white/10" />
        </section>

        {/* My Profile */}
        <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="border-b border-stone-100 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Your Matrimonial Profile
                </p>

                <h2 className="mt-2 font-serif text-xl font-bold text-burgundy">
                  {profile?.display_name ||
                    profile?.profile_code ||
                    "Profile not created"}
                </h2>

                <p className="mt-1 text-sm text-stone-500">
                  {profile
                    ? `Profile ID: ${profile.profile_code}`
                    : "Create your profile to begin your matrimonial journey."}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {profile && (
                  <span className="rounded-full bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800">
                    {profile.status}
                  </span>
                )}

                <Link
                  href="/my-profile"
                  className="rounded-xl bg-burgundy px-5 py-3 text-sm font-semibold text-white transition hover:bg-burgundy-dark"
                >
                  {profile ? "View / Update Profile" : "Create Profile"}
                </Link>
              </div>
            </div>
          </div>

          {profile ? (
            <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[220px_1fr]">

              {/* Profile photo */}
              <div>
                <div className="mx-auto aspect-[3/4] w-full max-w-[220px] overflow-hidden rounded-2xl border border-stone-200 bg-[#faf8f5]">
                  {profile.primary_photo_url ? (
                    <img
                      src={profile.primary_photo_url}
                      alt={`${profile.display_name || "Member"} profile photo`}
                      className="h-full w-full object-cover object-center"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <span className="font-serif text-6xl font-bold text-[#76263e]">
                        {(profile.display_name || user?.full_name || "M")
                          .charAt(0)
                          .toUpperCase()}
                      </span>
                    </div>
                  )}
                </div>

                <p className="mt-3 text-center text-xs text-stone-400">
                  Primary profile photo
                </p>
              </div>

              {/* Saved profile details */}
              <div>
                <h3 className="font-serif text-lg font-bold text-burgundy">
                  Personal Information
                </h3>

                <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  <DetailItem label="Full Name" value={profile.display_name} />
                  <DetailItem label="Gender" value={profile.gender} />
                  <DetailItem
                    label="Date of Birth"
                    value={
                      profile.date_of_birth
                        ? formatDate(profile.date_of_birth)
                        : null
                    }
                  />
                  <DetailItem
                    label="Age"
                    value={profile.age ? `${profile.age} years` : null}
                  />
                  <DetailItem
                    label="Height"
                    value={profile.height_cm ? `${profile.height_cm} cm` : null}
                  />
                  <DetailItem label="Marital Status" value={profile.marital_status} />
                  <DetailItem label="Mother Tongue" value={profile.mother_tongue} />
                  <DetailItem label="Religion" value={profile.religion} />
                  <DetailItem label="Community" value={profile.community} />
                  <DetailItem label="Location" value={profile.location} />
                  <DetailItem label="Education" value={profile.education} />
                  <DetailItem label="College" value={profile.college} />
                  <DetailItem label="Occupation" value={profile.occupation} />
                  <DetailItem label="Annual Income" value={profile.income} />
                  <DetailItem label="Work Location" value={profile.work_location} />
                  <DetailItem label="Family Type" value={profile.family_type} />
                  <DetailItem label="Family Values" value={profile.family_values} />
                  <DetailItem label="Native Place" value={profile.native_place} />
                  <DetailItem label="Rasi" value={profile.rasi} />
                  <DetailItem label="Nakshatra" value={profile.nakshatra} />
                  <DetailItem label="Lagnam" value={profile.lagnam} />
                  <DetailItem label="Gothram" value={profile.gothram} />
                  <DetailItem label="Birth Time" value={profile.birth_time} />
                  <DetailItem label="Birth Place" value={profile.birth_place} />
                  <DetailItem
                    label="Preferred Location"
                    value={profile.preferred_location}
                  />
                </div>

                {profile.expectations && (
                  <div className="mt-4 rounded-xl bg-[#faf8f5] p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">
                      Partner Expectations
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-stone-700">
                      {profile.expectations}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-7 text-center">
              <p className="text-sm text-stone-500">
                Your matrimonial profile has not been created yet.
              </p>
              <Link
                href="/my-profile"
                className="mt-4 inline-block rounded-xl bg-burgundy px-5 py-3 text-sm font-semibold text-white"
              >
                Create Your Profile
              </Link>
            </div>
          )}
        </section>

        {/* Identity Verification */}
        <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
          <SectionTitle
            title="Identity Verification"
            subtitle="Submit your identity document for private admin verification."
          />

          <div className="mt-5 rounded-xl bg-[#faf8f5] p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-stone-500">
              Verification Status
            </p>

            <p className="mt-2 text-lg font-bold text-burgundy">
              {idStatus.verification_status}
            </p>

            {idStatus.document_type && (
              <p className="mt-1 text-sm text-stone-600">
                Document type: {idStatus.document_type}
              </p>
            )}

            {idStatus.uploaded_at && (
              <p className="mt-1 text-xs text-stone-500">
                Submitted: {formatDate(idStatus.uploaded_at)}
              </p>
            )}

            {idStatus.rejection_reason && (
              <div className="mt-3 rounded-lg bg-rose-50 p-3">
                <p className="text-xs font-bold text-rose-700">
                  Admin rejection reason
                </p>
                <p className="mt-1 text-sm text-rose-700">
                  {idStatus.rejection_reason}
                </p>
              </div>
            )}
          </div>

          {canUploadID && (
            <div className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="identity-document-type"
                  className="mb-2 block text-sm font-semibold text-stone-700"
                >
                  ID Document Type
                </label>

                <input
                  id="identity-document-type"
                  type="text"
                  value={idType}
                  onChange={(event) => setIdType(event.target.value)}
                  placeholder="Enter your ID document type"
                  className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm outline-none focus:border-burgundy"
                />
              </div>

              <div>
                <label
                  htmlFor="identity-document-file"
                  className="mb-2 block text-sm font-semibold text-stone-700"
                >
                  Upload Document (PDF, JPG, JPEG or PNG — maximum 5 MB)
                </label>

                <input
                  id="identity-document-file"
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(event) =>
                    setIdFile(event.target.files?.[0] || null)
                  }
                  className="w-full rounded-xl border border-stone-300 p-3 text-sm"
                />
              </div>

              <button
                type="button"
                onClick={() => void handleIDUpload()}
                disabled={idUploading}
                className="rounded-xl bg-burgundy px-6 py-3 text-sm font-semibold text-white transition hover:bg-burgundy-dark disabled:opacity-50"
              >
                {idUploading ? "Uploading..." : "Submit ID Document"}
              </button>
            </div>
          )}

          {idStatus.verification_status === "Pending" && (
            <p className="mt-4 text-sm text-amber-700">
              Your document is awaiting admin verification.
            </p>
          )}

          {idStatus.verification_status === "Approved" && (
            <p className="mt-4 text-sm font-semibold text-emerald-700">
              Your identity has been verified.
            </p>
          )}

          {idMessage && (
            <p className="mt-4 text-sm text-emerald-700">
              {idMessage}
            </p>
          )}

          {idError && (
            <p className="mt-4 text-sm text-rose-700">
              {idError}
            </p>
          )}
        </section>

        {/* Free profile access and dashboard statistics */}
        <section className="grid gap-4 sm:grid-cols-2">
          <StatCard
            label="Profile Access"
            value="Free"
            detail="Browse approved matrimonial profiles without membership"
          />

          <StatCard
            label="Received Interests"
            value={receivedCount}
            detail={`${pendingCount} awaiting your response`}
          />
        </section>

        {/* Interests */}
        <section className="grid gap-6 lg:grid-cols-2">

          {/* Received */}
          <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
            <SectionTitle
              title="Received Interests"
              subtitle="People who have shown interest in your profile"
            />

            {actionSuccess && (
              <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">
                {actionSuccess}
              </p>
            )}

            {actionError && (
              <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
                {actionError}
              </p>
            )}

            <div className="mt-5 space-y-3">
              {interests.received.length === 0 ? (
                <div className="rounded-xl bg-[#faf8f5] p-7 text-center">
                  <p className="font-medium text-stone-600">
                    No received interests yet
                  </p>
                  <p className="mt-1 text-xs text-stone-400">
                    New interests will appear here.
                  </p>
                </div>
              ) : (
                interests.received.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-stone-100 bg-[#faf8f5] p-4"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div className="min-w-0">
                        <p className="font-semibold text-stone-800">
                          {item.sender_name}
                        </p>

                        <p className="mt-1 break-all text-xs text-stone-500">
                          {item.sender_email}
                        </p>

                        <p className="mt-2 text-xs text-stone-400">
                          Received {formatDate(item.created_at)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {item.status === "Pending" ? (
                          <>
                            <button
                              disabled={respondingId !== null}
                              onClick={() =>
                                void handleRespond(item.id, "Accepted")
                              }
                              className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                            >
                              {respondingId === item.id
                                ? "Please wait..."
                                : "Accept"}
                            </button>

                            <button
                              disabled={respondingId !== null}
                              onClick={() =>
                                void handleRespond(item.id, "Declined")
                              }
                              className="rounded-lg bg-stone-200 px-3 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-300 disabled:opacity-50"
                            >
                              Decline
                            </button>
                          </>
                        ) : (
                          <span className="rounded-full bg-white px-3 py-2 text-xs font-semibold text-stone-600">
                            {item.status}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Sent */}
          <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
            <SectionTitle
              title="Sent Interests"
              subtitle="Keep track of profiles you've contacted"
            />

            <div className="mt-5 space-y-3">
              {interests.sent.length === 0 ? (
                <div className="rounded-xl bg-[#faf8f5] p-7 text-center">
                  <p className="font-medium text-stone-600">
                    No sent interests yet
                  </p>

                  <p className="mt-1 text-xs text-stone-400">
                    Explore profiles and express your interest.
                  </p>

                  <Link
                    href="/profiles"
                    className="mt-4 inline-block text-sm font-bold text-burgundy underline"
                  >
                    Browse Profiles
                  </Link>
                </div>
              ) : (
                interests.sent.map((item) => (
                  <div
                    key={item.profile_code}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-stone-100 bg-[#faf8f5] p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="font-semibold text-stone-800">
                        {item.display_name}
                      </p>

                      <p className="mt-1 text-xs text-stone-500">
                        {item.profile_code} · {item.location}
                      </p>

                      <p className="mt-2 text-xs text-stone-400">
                        Sent {formatDate(item.created_at)}
                      </p>
                    </div>

                    <span className="w-fit rounded-full bg-white px-3 py-2 text-xs font-semibold text-burgundy">
                      {item.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Historical Payments */}
        <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
          <SectionTitle
            title="Payment History"
            subtitle="Your historical membership transaction records"
          />

          {sub?.payments?.length ? (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="bg-[#faf8f5] text-xs uppercase tracking-wide text-stone-500">
                  <tr>
                    <th className="p-4">Order ID</th>
                    <th className="p-4">Plan</th>
                    <th className="p-4">Amount</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Date</th>
                  </tr>
                </thead>

                <tbody>
                  {sub.payments.map((pay) => (
                    <tr
                      key={pay.id}
                      className="border-b border-stone-100 last:border-0"
                    >
                      <td className="p-4 font-mono text-xs text-stone-500">
                        {pay.razorpay_order_id || "—"}
                      </td>

                      <td className="p-4 font-medium text-stone-800">
                        {pay.plan}
                      </td>

                      <td className="p-4 font-semibold text-stone-800">
                        ₹{pay.amount_inr}
                      </td>

                      <td className="p-4">
                        <span className="rounded-full bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-700">
                          {pay.status}
                        </span>
                      </td>

                      <td className="p-4 text-xs text-stone-500">
                        {formatDate(pay.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="mt-5 rounded-xl bg-[#faf8f5] p-6 text-center">
              <p className="text-sm text-stone-500">
                No payment records available yet.
              </p>
            </div>
          )}
        </section>

        {/* Footer actions */}
        <section className="flex flex-col items-center justify-between gap-4 rounded-2xl bg-[#f1e9e6] p-6 sm:flex-row">
          <div>
            <h2 className="font-serif text-lg font-bold text-burgundy">
              Continue your journey
            </h2>

            <p className="mt-1 text-sm text-stone-600">
              Discover compatible profiles and manage your matrimonial profile.
            </p>
          </div>

          <Link
            href="/profiles"
            className="rounded-xl bg-burgundy px-6 py-3 text-sm font-semibold text-white transition hover:bg-burgundy-dark"
          >
            Explore Profiles
          </Link>
        </section>

      </div>
    </main>
  );
}
