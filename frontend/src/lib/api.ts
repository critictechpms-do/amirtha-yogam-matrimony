const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ||
  (typeof window !== "undefined" &&
  (window.location.hostname === "amirthayogam.com" ||
    window.location.hostname === "www.amirthayogam.com")
    ? "https://api.amirthayogam.com/api"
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
    const data = (await res.json()) as { access?: string };
    if (data.access) {
      setTokens(data.access);
      return data.access;
    }
  } catch {}
  return null;
}

export async function apiRequest<T>(path: string, options: RequestInit = {}, _retried = false): Promise<T> {
  const token = getAccessToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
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
      msg = parsed.detail || text;
    } catch {}
    throw new Error(msg || `Request failed (${res.status})`);
  }
  return res.json();
}

export async function registerUser(payload: Record<string, unknown>) {
  return apiRequest<{ id: number; email: string; otp_sent: boolean }>("/auth/register/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function verifyOtp(mobile_number: string, otp: string) {
  return apiRequest<{ verified: boolean }>("/auth/verify-otp/", {
    method: "POST",
    body: JSON.stringify({ mobile_number, otp }),
  });
}

export async function loginUser(email: string, password: string) {
  const data = await apiRequest<{ access: string; refresh: string }>("/auth/login/", {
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
  }>("/auth/me/");
}

export async function socialLogin(provider: "google" | "facebook", accessToken: string) {
  return apiRequest<{ access?: string; refresh?: string }>(`/auth/${provider}/`, {
    method: "POST",
    body: JSON.stringify({ access_token: accessToken }),
  });
}

export interface ProfileSummary {
  profile_code: string;
  display_name: string;
  gender: string;
  age: number;
  height_cm: number;
  marital_status: string;
  location: string;
  mother_tongue: string;
  religion: string;
  community: string;
  is_verified: boolean;
  status: string;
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
  preferred_location: string;
  expectations: string;
  remaining_views?: number | null;
}

export async function listProfiles(params: Record<string, string> = {}) {
  const qs = new URLSearchParams(params).toString();
  return apiRequest<{ count: number; results: ProfileSummary[] }>(`/profiles/${qs ? `?${qs}` : ""}`);
}

export async function createOrUpdateProfile(payload: Record<string, unknown>) {
  return apiRequest<{ profile_code: string; status: string }>("/profiles/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getMyProfile() {
  return apiRequest<{ profile: ProfileFull | null }>("/profiles/me/");
}

export async function unlockProfile(profileCode: string) {
  return apiRequest<ProfileFull>(`/profiles/${profileCode}/`);
}

export async function expressInterest(profileCode: string) {
  return apiRequest<{ profile_code: string; status: string; created: boolean }>(
    `/matchmaking/interest/${profileCode}/`,
    { method: "POST" }
  );
}

export async function listInterests() {
  return apiRequest<{
    sent: Array<{ profile_code: string; display_name: string; location: string; status: string; created_at: string }>;
    received: Array<{ id: number; sender_email: string; sender_name: string; status: string; created_at: string }>;
  }>("/matchmaking/interests/");
}

export async function respondInterest(interestId: number, status: "Accepted" | "Declined") {
  return apiRequest<{ id: number; status: string }>(`/matchmaking/interest/${interestId}/respond/`, {
    method: "POST",
    body: JSON.stringify({ status }),
  });
}

export async function toggleShortlist(profileCode: string) {
  return apiRequest<{ profile_code: string; shortlisted: boolean }>("/matchmaking/shortlist/", {
    method: "POST",
    body: JSON.stringify({ profile_code: profileCode }),
  });
}

export async function listPlans() {
  return apiRequest<{
    results: Array<{ id: number; name: string; price_inr: number; profile_view_limit: number; validity_days: number }>;
  }>("/subscriptions/plans/");
}

export async function getMySubscription() {
  return apiRequest<{
    active: boolean;
    plan_name: string;
    total_quota: number;
    views_used: number;
    remaining_views: number;
    expires_at: string | null;
    unlocked_profile_codes: string[];
    payments: Array<{ id: number; plan: string; amount_inr: number; razorpay_order_id: string; status: string; created_at: string }>;
  }>("/subscriptions/me/");
}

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
  return apiRequest<{ status: string; plan_name: string; remaining_views: number; expires_at: string }>(
    "/subscriptions/verify-payment/",
    { method: "POST", body: JSON.stringify(payload) }
  );
}

export async function adminListProfiles(status?: string) {
  const qs = status ? `?status=${encodeURIComponent(status)}` : "";
  return apiRequest<{ results: ProfileSummary[] }>(`/admin/profiles/${qs}`);
}

export async function adminApproveProfile(profileCode: string) {
  return apiRequest<{ profile_code: string; status: string }>(`/admin/profiles/${profileCode}/approve/`, {
    method: "POST",
  });
}

export async function adminRejectProfile(profileCode: string) {
  return apiRequest<{ profile_code: string; status: string }>(`/admin/profiles/${profileCode}/reject/`, {
    method: "POST",
  });
}

export async function adminAuditLogs() {
  return apiRequest<{ results: Array<{ id: number; actor: string; action: string; created_at: string }> }>(
    "/admin/audit-logs/"
  );
}

export async function submitEnquiry(payload: { name: string; phone: string; subject: string; message: string }) {
  return apiRequest<{ id: number; status: string }>("/admin/enquiries/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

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
  return apiRequest<{ results: AdminEnquiryItem[] }>("/admin/enquiries/list/");
}
