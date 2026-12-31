
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  adminApproveProfile,
  adminAuditLogs,
  adminListEnquiries,
  adminListProfiles,
  adminRejectProfile,
  AdminEnquiryItem,
  ProfileSummary,
} from "@/lib/api";

type AuditLogItem = {
  id: number;
  actor: string;
  action: string;
  created_at: string;
};

export default function AdminPage() {
  const [profiles, setProfiles] = useState<ProfileSummary[]>([]);
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [enquiries, setEnquiries] = useState<AdminEnquiryItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionCode, setActionCode] = useState("");
  const [err, setErr] = useState("");
  const [success, setSuccess] = useState("");

  const load = useCallback(async (showRefresh = false) => {
    try {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setErr("");

      const [p, l, e] = await Promise.all([
        adminListProfiles(),
        adminAuditLogs(),
        adminListEnquiries(),
      ]);

      setProfiles(p.results || []);
      setLogs(l.results || []);
      setEnquiries(e.results || []);
    } catch (error) {
      setErr(
        error instanceof Error
          ? error.message
          : "Admin staff login required. Could not load admin information."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleApprove(code: string) {
    try {
      setActionCode(code);
      setErr("");
      setSuccess("");

      await adminApproveProfile(code);

      setSuccess(`Profile ${code} approved successfully.`);
      await load(true);
    } catch (error) {
      setErr(
        error instanceof Error
          ? error.message
          : `Could not approve profile ${code}.`
      );
    } finally {
      setActionCode("");
    }
  }

  async function handleReject(code: string) {
    const confirmed = window.confirm(
      `Are you sure you want to reject profile ${code}?`
    );

    if (!confirmed) return;

    try {
      setActionCode(code);
      setErr("");
      setSuccess("");

      await adminRejectProfile(code);

      setSuccess(`Profile ${code} rejected successfully.`);
      await load(true);
    } catch (error) {
      setErr(
        error instanceof Error
          ? error.message
          : `Could not reject profile ${code}.`
      );
    } finally {
      setActionCode("");
    }
  }

  function formatDate(value: string) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Date unavailable";
    }

    return date.toLocaleString();
  }

  function getStatusClass(status: string) {
    const value = status?.toLowerCase();

    if (value === "approved") {
      return "bg-emerald-100 text-emerald-700";
    }

    if (value === "rejected") {
      return "bg-rose-100 text-rose-700";
    }

    return "bg-amber-100 text-amber-700";
  }

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center">
          <p className="text-sm text-stone-500">
            Loading admin dashboard...
          </p>
        </div>
      </div>
    );
  }

  if (err && profiles.length === 0 && logs.length === 0 && enquiries.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center space-y-3">
          <h1 className="font-serif text-2xl font-bold text-burgundy">
            Admin Moderation
          </h1>

          <p className="text-sm text-rose-600">
            {err}
          </p>

          <button
            onClick={() => void load()}
            className="rounded-xl bg-burgundy px-5 py-2.5 text-sm font-semibold text-white"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-burgundy">
            Admin Moderation Queue
          </h1>

          <p className="mt-1 text-sm text-stone-600">
            Manage matrimonial profiles, member enquiries and admin activity.
          </p>
        </div>

        <button
          onClick={() => void load(true)}
          disabled={refreshing}
          className="rounded-xl border border-burgundy px-4 py-2 text-sm font-semibold text-burgundy disabled:opacity-50"
        >
          {refreshing ? "Refreshing..." : "Refresh Dashboard"}
        </button>
      </div>

      {err && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
        >
          {err}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
        >
          {success}
        </div>
      )}

      {/* Profile moderation */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-xl font-bold text-burgundy">
            Matrimonial Profile Approval
          </h2>

          <span className="rounded-full bg-ivory px-3 py-1 text-xs font-semibold text-stone-600">
            {profiles.length} Profiles
          </span>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
          <table className="w-full min-w-[650px] text-sm text-left">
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
              {profiles.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="p-8 text-center text-stone-500"
                  >
                    No profiles available for moderation.
                  </td>
                </tr>
              ) : (
                profiles.map((p) => {
                  const isBusy = actionCode === p.profile_code;
                  const status = p.status || "Pending";
                  const isApproved =
                    status.toLowerCase() === "approved";
                  const isRejected =
                    status.toLowerCase() === "rejected";

                  return (
                    <tr
                      key={p.profile_code}
                      className="border-b border-stone-100"
                    >
                      <td className="p-4 font-mono">
                        {p.profile_code}
                      </td>

                      <td className="p-4 font-semibold text-charcoal">
                        {p.display_name}
                      </td>

                      <td className="p-4 text-stone-600">
                        {p.location || "—"}
                      </td>

                      <td className="p-4">
                        <span
                          className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${getStatusClass(
                            status
                          )}`}
                        >
                          {status}
                        </span>
                      </td>

                      <td className="p-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() =>
                              void handleApprove(p.profile_code)
                            }
                            disabled={isBusy || isApproved}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {isBusy ? "Please wait..." : "Approve"}
                          </button>

                          <button
                            onClick={() =>
                              void handleReject(p.profile_code)
                            }
                            disabled={isBusy || isRejected}
                            className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Member enquiries */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-xl font-bold text-burgundy">
            Member Enquiries
          </h2>

          <span className="rounded-full bg-ivory px-3 py-1 text-xs font-semibold text-stone-600">
            {enquiries.length} Enquiries
          </span>
        </div>

        {enquiries.length === 0 ? (
          <p className="text-sm text-stone-500">
            No enquiries submitted yet.
          </p>
        ) : (
          <div className="space-y-3">
            {enquiries.map((enq: AdminEnquiryItem) => (
              <div
                key={enq.id}
                className="rounded-xl bg-ivory p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-charcoal">
                    {enq.name}
                    <span className="ml-2 font-mono text-xs text-stone-500">
                      {enq.phone}
                    </span>
                  </div>

                  <div className="mt-1 text-xs font-semibold text-burgundy">
                    {enq.subject}
                  </div>

                  <p className="mt-1 whitespace-pre-wrap break-words text-sm text-stone-600">
                    {enq.message}
                  </p>
                </div>

                <span className="shrink-0 text-xs text-stone-400">
                  {formatDate(enq.created_at)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Audit logs */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
        <h2 className="font-serif text-xl font-bold text-burgundy">
          Admin Audit Logs
        </h2>

        {logs.length === 0 ? (
          <p className="text-sm text-stone-500">
            No admin activity recorded yet.
          </p>
        ) : (
          <div className="space-y-3">
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex flex-col gap-1 border-b border-stone-100 pb-3 sm:flex-row sm:items-start sm:justify-between"
              >
                <span className="text-sm text-charcoal">
                  <strong>{log.actor}:</strong> {log.action}
                </span>

                <span className="shrink-0 text-xs text-stone-400">
                  {formatDate(log.created_at)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
