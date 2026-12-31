
const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ||
  (typeof window !== "undefined" &&
  (window.location.hostname === "amirthayogam.com" ||
    window.location.hostname === "www.amirthayogam.com")
    ? "https://amirtha-yogam-9fd7eb36b014.herokuapp.com/api"
    : "http://127.0.0.1:8000/api");

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("ay_access_token");
}

export function setTokens(access: string, refresh?: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem("ay_access_token", access);
  if (refresh) localStorage.setItem("ay_refresh_token", refresh);
}

export function clearTokens() {
  if (typeof window === "undefined") return;
  localStorage.removeItem("ay_access_token");
  localStorage.removeItem("ay_refresh_token");
}

export function logoutUser() {
  clearTokens();
}

async function readJsonResponse<T>(res: Response): Promise<T> {
  const text = await res.text();

  if (!text) {
    throw new Error(`The API returned an empty response (${res.status}).`);
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    if (/^\\s*<!doctype html|^\\s*<html/i.test(text)) {
      throw new Error(
        `The API URL returned an HTML page instead of JSON (${res.status}). Check the backend deployment URL and API routing.`
      );
    }
    throw new Error(`The API returned an invalid response (${res.status}).`);
  }
}

async function tryRefreshToken(): Promise<string | null> {
  if (typeof window === "undefined") return null;

  const refresh = localStorage.getItem("ay_refresh_token");
  if (!refresh) return null;

  try {
    const res = await fetch(`${API_BASE}/auth/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh }),
    });

    if (!res.ok) {
      clearTokens();
      return null;
    }

    const data = await readJsonResponse<{ access?: string }>(res);

    if (data.access) {
      setTokens(data.access);
      return data.access;
    }
  } catch {
    return null;
  }

  return null;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  _retried = false
): Promise<T> {
  const token = getAccessToken();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401 && !_retried && !path.startsWith("/auth/")) {
    const refreshed = await tryRefreshToken();

    if (refreshed) {
      return apiRequest<T>(path, options, true);
    }
  }

  if (!res.ok) {
    const text = await res.text();
    let msg = text;

    try {
      const parsed = JSON.parse(text);
      msg = parsed.detail || parsed.error || text;
    } catch {
      // Keep original response text.
    }

    throw new Error(msg || `Request failed (${res.status})`);
  }

  return readJsonResponse<T>(res);
}

// =====================================================
// AUTHENTICATION
// =====================================================

export async function registerUser(
  payload: Record<string, unknown>
) {
  const res = await fetch(`${API_BASE}/auth/register/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text();
    let message = text;

    try {
      const parsed = JSON.parse(text);
      message = parsed.detail || parsed.error || text;
    } catch {
      // Keep original response text.
    }

    throw new Error(message || `Registration failed (${res.status})`);
  }

  return readJsonResponse<{
    id: number;
    email: string;
    otp_sent: boolean;
    detail: string;
  }>(res);
}

export async function loginUser(email: string, password: string) {
  const data = await apiRequest<{
    access: string;
    refresh: string;
  }>("/auth/login/", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

  setTokens(data.access, data.refresh);
  return data;
}

export async function getMe() {
  return apiRequest<{
    id: number;
    email: string;
    full_name: string;
    mobile_number: string;
    gender: string;
    is_mobile_verified: boolean;
    is_staff: boolean;
    is_suspended?: boolean;
    is_email_verified?: boolean;
    id_verification_status?: string;
  }>("/auth/me/");
}

export async function socialLogin(
  provider: "google" | "facebook",
  accessToken: string
) {
  const res = await fetch(`${API_BASE}/auth/${provider}/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      access_token: accessToken,
    }),
  });

  const data = await readJsonResponse<{
    access?: string;
    refresh?: string;
    detail?: string;
    error?: string;
    non_field_errors?: string[];
  }>(res);

  if (!res.ok) {
    const message =
      data.detail ||
      data.error ||
      data.non_field_errors?.[0] ||
      "Social sign-in failed. Please try again.";

    throw new Error(
      typeof message === "string" ? message : JSON.stringify(message)
    );
  }

  if (!data.access) {
    throw new Error("The server did not return an access token.");
  }

  setTokens(data.access, data.refresh);
  return data;
}

// =====================================================
// PROFILE INTERFACES
// =====================================================

export interface ProfilePhoto {
  id: number;
  image_url: string;
  is_primary: boolean;
  moderation_status?: string;
}

export interface ProfileSummary {
  profile_code: string;
  display_name: string;
  gender: string;
  date_of_birth: string | null;
  age: number;
  height_cm: number;
  marital_status: string;
  location: string;
  mother_tongue: string;
  religion: string;
  community: string;
  is_verified: boolean;
  status: string;
  primary_photo_url?: string | null;
  photos?: ProfilePhoto[];
}

export interface ProfileFull extends ProfileSummary {
  education: string;
  college: string;
  occupation: string;
  income: string;
  work_location: string;
  father_occ: string;
  mother_occ: string;
  family_type: string;
  family_values: string;
  native_place: string;
  rasi: string;
  nakshatra: string;
  lagnam: string;
  gothram: string;
  birth_time: string;
  birth_place: string;
  preferred_location: string;
  expectations: string;
}

// =====================================================
// PROFILE LISTING AND MANAGEMENT
// =====================================================

export async function listProfiles(
  params: Record<string, string> = {}
) {
  const qs = new URLSearchParams(params).toString();

  return apiRequest<{
    count: number;
    results: ProfileSummary[];
  }>(`/profiles/${qs ? `?${qs}` : ""}`);
}

export async function createOrUpdateProfile(
  payload: Record<string, unknown>
) {
  return apiRequest<{
    profile_code: string;
    status: string;
    created?: boolean;
    date_of_birth?: string | null;
    age?: number;
  }>("/profiles/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// =====================================================
// PROFILE PHOTO UPLOAD
// =====================================================

export async function uploadProfilePhotos(files: File[]) {
  if (!files.length) {
    throw new Error("Please select at least one photo.");
  }

  const formData = new FormData();

  files.forEach((file) => {
    formData.append("photos", file);
  });

  async function sendUpload(token: string | null) {
    const headers: Record<string, string> = {};

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    return fetch(`${API_BASE}/profiles/photos/upload/`, {
      method: "POST",
      headers,
      body: formData,
    });
  }

  let response = await sendUpload(getAccessToken());

  if (response.status === 401) {
    const refreshed = await tryRefreshToken();

    if (refreshed) {
      response = await sendUpload(refreshed);
    }
  }

  if (!response.ok) {
    const text = await response.text();
    let message = text;

    try {
      const parsed = JSON.parse(text);
      message = parsed.detail || parsed.error || text;
    } catch {
      // Keep original response text.
    }

    throw new Error(message || "Photo upload failed.");
  }

  return response.json();
}

export async function getMyProfile() {
  return apiRequest<{
    profile: ProfileFull | null;
  }>("/profiles/me/");
}

export async function unlockProfile(profileCode: string) {
  return apiRequest<ProfileFull & {
    remaining_views?: number | null;
  }>(`/profiles/${profileCode}/`);
}

// =====================================================
// ID DOCUMENT VERIFICATION
// =====================================================

export interface IDDocumentStatus {
  uploaded: boolean;
  document_type?: string;
  verification_status: string;
  rejection_reason?: string;
  uploaded_at?: string | null;
  reviewed_at?: string | null;
}

export async function getIDDocumentStatus() {
  return apiRequest<IDDocumentStatus>("/auth/id-document/");
}

export async function uploadIDDocument(
  documentType: string,
  documentFile: File
) {
  if (!documentType.trim()) {
    throw new Error("Please select an ID document type.");
  }

  if (!documentFile) {
    throw new Error("Please select your ID document.");
  }

  const allowedExtensions = ["pdf", "jpg", "jpeg", "png"];
  const extension = documentFile.name.split(".").pop()?.toLowerCase();

  if (!extension || !allowedExtensions.includes(extension)) {
    throw new Error("Only PDF, JPG, JPEG and PNG files are allowed.");
  }

  if (documentFile.size > 5 * 1024 * 1024) {
    throw new Error("Maximum document size is 5 MB.");
  }

  const formData = new FormData();
  formData.append("document_type", documentType);
  formData.append("document_file", documentFile);

  async function sendUpload(token: string | null) {
    const headers: Record<string, string> = {};

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    return fetch(`${API_BASE}/auth/id-document/`, {
      method: "POST",
      headers,
      body: formData,
    });
  }

  let response = await sendUpload(getAccessToken());

  if (response.status === 401) {
    const refreshed = await tryRefreshToken();

    if (refreshed) {
      response = await sendUpload(refreshed);
    }
  }

  if (!response.ok) {
    const text = await response.text();
    let message = text;

    try {
      const parsed = JSON.parse(text);
      message = parsed.detail || parsed.error || text;
    } catch {
      // Keep original response text.
    }

    throw new Error(message || "ID document upload failed.");
  }

  return response.json() as Promise<{
    detail: string;
    verification_status: string;
    document_type: string;
  }>;
}

// =====================================================
// MATCHMAKING
// =====================================================

export async function expressInterest(profileCode: string) {
  return apiRequest<{
    profile_code: string;
    status: string;
    created: boolean;
  }>(`/matchmaking/interest/${profileCode}/`, {
    method: "POST",
  });
}

export async function listInterests() {
  return apiRequest<{
    sent: Array<{
      profile_code: string;
      display_name: string;
      location: string;
      status: string;
      created_at: string;
    }>;
    received: Array<{
      id: number;
      sender_email: string;
      sender_name: string;
      status: string;
      created_at: string;
    }>;
  }>("/matchmaking/interests/");
}

export async function respondInterest(
  interestId: number,
  status: "Accepted" | "Declined"
) {
  return apiRequest<{
    id: number;
    status: string;
  }>(`/matchmaking/interest/${interestId}/respond/`, {
    method: "POST",
    body: JSON.stringify({ status }),
  });
}

export async function toggleShortlist(profileCode: string) {
  return apiRequest<{
    profile_code: string;
    shortlisted: boolean;
  }>("/matchmaking/shortlist/", {
    method: "POST",
    body: JSON.stringify({ profile_code: profileCode }),
  });
}

// =====================================================
// SUBSCRIPTIONS AND HISTORICAL PAYMENTS
// =====================================================

export async function listPlans() {
  return apiRequest<{
    results: Array<{
      id: number;
      name: string;
      price_inr: number;
      profile_view_limit: number;
      validity_days: number;
    }>;
  }>("/subscriptions/plans/");
}

export async function getMySubscription() {
  return apiRequest<{
    active: boolean;
    plan_name: string;
    total_quota: number;
    views_used: number;
    remaining_views: number | null;
    expires_at: string | null;
    unlocked_profile_codes: string[];
    payments: Array<{
      id: number;
      plan: string;
      amount_inr: number;
      razorpay_order_id: string;
      status: string;
      created_at: string;
    }>;
  }>("/subscriptions/me/");
}

// Retained for compatibility with historical payment records.
// New paid membership purchases are disabled by the backend.

export async function createSubscriptionOrder(planId: number) {
  return apiRequest<{
    order_id: string;
    amount_inr: number;
    amount_paise: number;
    currency: string;
    plan_name: string;
    razorpay_key_id: string;
  }>("/subscriptions/create-order/", {
    method: "POST",
    body: JSON.stringify({ plan_id: planId }),
  });
}

export async function verifySubscriptionPayment(payload: {
  razorpay_order_id: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
}) {
  return apiRequest<{
    status: string;
    plan_name: string;
    remaining_views: number | null;
    expires_at: string | null;
  }>("/subscriptions/verify-payment/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// =====================================================
// ADMIN
// =====================================================

export async function adminListProfiles(status?: string) {
  const qs = status
    ? `?status=${encodeURIComponent(status)}`
    : "";

  return apiRequest<{
    results: ProfileSummary[];
  }>(`/admin/profiles/${qs}`);
}

export async function adminApproveProfile(profileCode: string) {
  return apiRequest<{
    profile_code: string;
    status: string;
  }>(`/admin/profiles/${profileCode}/approve/`, {
    method: "POST",
  });
}

export async function adminRejectProfile(profileCode: string) {
  return apiRequest<{
    profile_code: string;
    status: string;
  }>(`/admin/profiles/${profileCode}/reject/`, {
    method: "POST",
  });
}

// =====================================================
// ADMIN AUDIT LOGS
// =====================================================

export async function adminAuditLogs() {
  return apiRequest<{
    results: Array<{
      id: number;
      actor: string;
      action: string;
      created_at: string;
    }>;
  }>("/admin/audit-logs/");
}

// =====================================================
// PUBLIC ENQUIRY SUBMISSION
// =====================================================

export async function submitEnquiry(payload: {
  name: string;
  phone: string;
  subject: string;
  message: string;
}) {
  return apiRequest<{ id: number; status: string }>("/admin/enquiries/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// =====================================================
// ADMIN ENQUIRY MANAGEMENT
// =====================================================

export interface AdminEnquiryItem {
  id: number;
  name: string;
  phone: string;
  subject: string;
  message: string;
  status: string;
  created_at: string;
}

export async function adminListEnquiries() {
  return apiRequest<{ results: AdminEnquiryItem[] }>(
    "/admin/enquiries/list/"
  );
}
