"use client";

import { useEffect, useState } from "react";
import {
  adminApproveProfile,
  adminAuditLogs,
  adminListEnquiries,
  adminListProfiles,
  adminRejectProfile,
  AdminEnquiryItem,
  ProfileSummary,
} from "@/lib/api";

export default function AdminPage() {
  const [profiles, setProfiles] = useState<ProfileSummary[]>([]);
  const [logs, setLogs] = useState<Array<{ id: number; actor: string; action: string; created_at: string }>>([]);
  const [enquiries, setEnquiries] = useState<AdminEnquiryItem[]>([]);
  const [err, setErr] = useState("");

  async function load() {
    try {
      const [p, l, e] = await Promise.all([adminListProfiles(), adminAuditLogs(), adminListEnquiries()]);
      setProfiles(p.results || []);
      setLogs(l.results || []);
      setEnquiries(e.results || []);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Admin staff login required.");
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleApprove(code: string) {
    await adminApproveProfile(code);
    load();
  }

  async function handleReject(code: string) {
    await adminRejectProfile(code);
    load();
  }

  if (err) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center space-y-2">
          <h1 className="font-serif text-2xl font-bold text-burgundy">Admin Moderation</h1>
          <p className="text-sm text-stone-600">{err}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <h1 className="font-serif text-3xl font-bold text-burgundy">Admin Moderation Queue</h1>

      <div className="bg-white rounded-2xl border border-stone-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-ivory border-b border-stone-200 text-stone-600">
            <tr>
              <th className="p-4">Code</th>
              <th className="p-4">Name</th>
              <th className="p-4">Location</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {profiles.map((p) => (
              <tr key={p.profile_code} className="border-b border-stone-100">
                <td className="p-4 font-mono">{p.profile_code}</td>
                <td className="p-4 font-semibold">{p.display_name}</td>
                <td className="p-4">{p.location}</td>
                <td className="p-4">{p.status}</td>
                <td className="p-4 text-right space-x-2">
                  <button
                    onClick={() => handleApprove(p.profile_code)}
                    className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => handleReject(p.profile_code)}
                    className="px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                  >
                    Reject
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-3">
        <h2 className="font-serif text-xl font-bold text-burgundy">Member Enquiries</h2>
        {enquiries.length === 0 ? (
          <p className="text-sm text-stone-500">No enquiries submitted yet.</p>
        ) : (
          <div className="space-y-2 text-sm">
            {enquiries.map((enq) => (
              <div key={enq.id} className="p-3 rounded-xl bg-ivory flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <div className="font-semibold text-charcoal">
                    {enq.name} · <span className="font-mono text-xs text-stone-500">{enq.phone}</span>
                  </div>
                  <div className="text-xs font-medium text-burgundy">{enq.subject}</div>
                  <p className="text-stone-600 text-xs mt-0.5">{enq.message}</p>
                </div>
                <span className="text-xs text-stone-400 shrink-0">{new Date(enq.created_at).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-3">
        <h2 className="font-serif text-xl font-bold text-burgundy">Audit Logs</h2>
        <div className="space-y-2 text-sm">
          {logs.map((log) => (
            <div key={log.id} className="flex justify-between border-b border-stone-100 pb-2">
              <span><strong>{log.actor}:</strong> {log.action}</span>
              <span className="text-xs text-stone-400">{new Date(log.created_at).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
