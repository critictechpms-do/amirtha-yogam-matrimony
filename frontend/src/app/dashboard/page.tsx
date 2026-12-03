
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getMe, getMyProfile, getMySubscription, listInterests, respondInterest } from "@/lib/api";

export default function DashboardPage() {
  const [user, setUser] = useState<{ full_name: string; email: string } | null>(null);
  const [sub, setSub] = useState<{
    plan_name: string;
    total_quota: number;
    views_used: number;
    remaining_views: number;
    unlocked_profile_codes: string[];
    payments: Array<{ id: number; plan: string; amount_inr: number; razorpay_order_id: string; status: string; created_at: string }>;
  } | null>(null);

  const [profile, setProfile] = useState<{ profile_code: string; status: string } | null>(null);

  const [interests, setInterests] = useState<{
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
  }>({ sent: [], received: [] });

  const [err, setErr] = useState("");

  async function loadAll() {
    try {
      const [me, s, p, intr] = await Promise.all([
        getMe(),
        getMySubscription(),
        getMyProfile(),
        listInterests(),
      ]);
      setUser(me);
      setSub(s);
      setProfile(p.profile);
      setInterests(intr);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Please sign in to view your dashboard.");
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleRespond(id: number, status: "Accepted" | "Declined") {
    await respondInterest(id, status);
    loadAll();
  }

  if (err) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center space-y-3">
          <h1 className="font-serif text-2xl font-bold text-burgundy">Member Dashboard</h1>
          <p className="text-sm text-stone-600">{err}</p>
          <Link
            href="/register"
            className="inline-block mt-2 px-5 py-2.5 rounded-xl bg-burgundy text-white text-sm font-semibold hover:bg-burgundy-dark transition"
          >
            Sign In / Register
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-bold text-burgundy">
          Welcome, {user?.full_name || user?.email || "Member"}
        </h1>
        <p className="text-sm text-stone-600">
          Profile: {profile ? `${profile.profile_code} (${profile.status})` : "Not created yet"}
        </p>
      </div>

      {sub && (
        <div className="grid sm:grid-cols-3 gap-5">
          <div className="bg-white rounded-2xl border border-stone-200 p-5">
            <div className="text-xs text-stone-500 font-semibold uppercase">Active Plan</div>
            <div className="font-serif text-xl font-bold text-burgundy mt-1">{sub.plan_name}</div>
          </div>
          <div className="bg-white rounded-2xl border border-stone-200 p-5">
            <div className="text-xs text-stone-500 font-semibold uppercase">Remaining Profile Views</div>
            <div className="font-serif text-2xl font-bold text-charcoal mt-1">
              {sub.remaining_views} / {sub.total_quota}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-stone-200 p-5">
            <div className="text-xs text-stone-500 font-semibold uppercase">Unlocked Profiles</div>
            <div className="text-sm text-stone-700 mt-1">
              {sub.unlocked_profile_codes.length ? sub.unlocked_profile_codes.join(", ") : "None yet"}
            </div>
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
          <h2 className="font-serif text-xl font-bold text-burgundy">Received Interests</h2>
          {interests.received.length === 0 ? (
            <p className="text-sm text-stone-500">No received interests yet.</p>
          ) : (
            <div className="space-y-3">
              {interests.received.map((item) => (
                <div key={item.id} className="flex items-center justify-between p-3 rounded-xl bg-ivory">
                  <div>
                    <div className="text-sm font-semibold">{item.sender_name}</div>
                    <div className="text-xs text-stone-500">Status: {item.status}</div>
                  </div>
                  {item.status === "Pending" && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleRespond(item.id, "Accepted")}
                        className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                      >
                        Accept
                      </button>
                      <button
                        onClick={() => handleRespond(item.id, "Declined")}
                        className="px-3 py-1 rounded-lg bg-stone-200 text-stone-700 text-xs font-semibold"
                      >
                        Decline
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
          <h2 className="font-serif text-xl font-bold text-burgundy">Sent Interests</h2>
          {interests.sent.length === 0 ? (
            <p className="text-sm text-stone-500">No sent interests yet.</p>
          ) : (
            <div className="space-y-3">
              {interests.sent.map((item) => (
                <div key={item.profile_code} className="flex items-center justify-between p-3 rounded-xl bg-ivory">
                  <div>
                    <div className="text-sm font-semibold">
                      {item.display_name} ({item.profile_code})
                    </div>
                    <div className="text-xs text-stone-500">{item.location}</div>
                  </div>
                  <span className="text-xs font-semibold text-burgundy">{item.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {sub && sub.payments && sub.payments.length > 0 && (
        <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
          <h2 className="font-serif text-xl font-bold text-burgundy">Payment History</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-ivory border-b border-stone-200 text-stone-600">
                <tr>
                  <th className="p-3">Order ID</th>
                  <th className="p-3">Plan</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Date</th>
                </tr>
              </thead>
              <tbody>
                {sub.payments.map((pay) => (
                  <tr key={pay.id} className="border-b border-stone-100">
                    <td className="p-3 font-mono text-xs">{pay.razorpay_order_id}</td>
                    <td className="p-3 font-medium">{pay.plan}</td>
                    <td className="p-3">₹{pay.amount_inr}</td>
                    <td className="p-3">{pay.status}</td>
                    <td className="p-3 text-xs text-stone-500">{new Date(pay.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
