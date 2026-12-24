"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  adminService,
  AdminPermissionDef,
  AdminTeamMember,
} from "@/services/adminService";
import {
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  ShieldPlus,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function AdminTeamPage() {
  const [members, setMembers] = useState<AdminTeamMember[]>([]);
  const [availablePerms, setAvailablePerms] = useState<AdminPermissionDef[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Grant access form
  const [email, setEmail] = useState("");
  const [selectedPerms, setSelectedPerms] = useState<string[]>(["overview", "users"]);
  const [submitting, setSubmitting] = useState(false);

  // Per-member editing state
  const [savingId, setSavingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.getTeam();
      setAvailablePerms(res.available_permissions);
      setMembers(res.members);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || "Only the Super Admin Owner can manage team access.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleNewPerm = (key: string) => {
    setSelectedPerms((prev) =>
      prev.includes(key) ? prev.filter((p) => p !== key) : [...prev, key]
    );
  };

  const handleGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!email.trim()) {
      setError("Please enter the team member's registered email.");
      return;
    }
    if (selectedPerms.length === 0) {
      setError("Select at least one section permission.");
      return;
    }

    setSubmitting(true);
    try {
      await adminService.grantTeamMember({
        email: email.trim().toLowerCase(),
        permissions: selectedPerms,
      });
      setEmail("");
      setSelectedPerms(["overview", "users"]);
      setSuccess("Admin access granted successfully.");
      await load();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || "Could not grant admin access.");
    } finally {
      setSubmitting(false);
    }
  };

  const toggleMemberPerm = async (member: AdminTeamMember, key: string) => {
    if (member.is_super_admin) return;
    const has = member.permissions.includes(key);
    const next = has
      ? member.permissions.filter((p) => p !== key)
      : [...member.permissions, key];

    if (next.length === 0) {
      setError("A team admin must have at least one permission (or revoke their access).");
      return;
    }

    setSavingId(member.id);
    setError(null);
    setSuccess(null);
    try {
      await adminService.updateTeamMember(member.id, next);
      setMembers((prev) =>
        prev.map((m) => (m.id === member.id ? { ...m, permissions: next } : m))
      );
      setSuccess(`Updated permissions for ${member.name}.`);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || "Failed to update permissions.");
    } finally {
      setSavingId(null);
    }
  };

  const handleRevoke = async (member: AdminTeamMember) => {
    if (member.is_super_admin) return;
    setSavingId(member.id);
    setError(null);
    setSuccess(null);
    try {
      await adminService.revokeTeamMember(member.id);
      setMembers((prev) => prev.filter((m) => m.id !== member.id));
      setSuccess(`Admin access revoked from ${member.name}.`);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || "Failed to revoke access.");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <AdminShell
      title="Team & Access"
      subtitle="Delegate granular Admin Panel sections to trusted team members. Only the Owner can manage access."
    >
      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Grant Access Card */}
      <form
        onSubmit={handleGrant}
        className="bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-2xs space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200/80 text-[#B45309] flex items-center justify-center shrink-0">
            <ShieldPlus className="w-4.5 h-4.5" />
          </div>
          <div>
            <h2 className="text-sm font-black text-[#141210]">Add Team Admin</h2>
            <p className="text-[11px] text-stone-500 font-medium">
              Enter the email of an existing MyVello account and select allowed sections.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="teammate@myvello.app"
            className="flex-1 h-10 px-3.5 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-semibold text-[#141210] placeholder:text-stone-400 focus:outline-none focus:border-[#B45309] focus:bg-white"
          />
          <button
            type="submit"
            disabled={submitting}
            className="h-10 px-5 rounded-xl bg-[#141210] hover:bg-[#292524] text-white text-xs font-bold cursor-pointer disabled:opacity-50 shrink-0"
          >
            {submitting ? "Granting..." : "Grant Access"}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {availablePerms.map((perm) => {
            const active = selectedPerms.includes(perm.key);
            return (
              <button
                key={perm.key}
                type="button"
                onClick={() => toggleNewPerm(perm.key)}
                className={cn(
                  "p-3 rounded-xl border text-left transition-all cursor-pointer",
                  active
                    ? "bg-amber-50 border-amber-300 ring-1 ring-amber-500/20"
                    : "bg-[#FAF8F4] border-[#E7E5E0] hover:border-stone-300"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#141210]">{perm.label}</span>
                  <span
                    className={cn(
                      "w-4 h-4 rounded flex items-center justify-center border text-[10px] font-black",
                      active
                        ? "bg-[#B45309] border-[#B45309] text-white"
                        : "bg-white border-stone-300"
                    )}
                  >
                    {active ? "✓" : ""}
                  </span>
                </div>
                <p className="text-[10.5px] text-stone-500 mt-1 leading-snug">
                  {perm.description}
                </p>
              </button>
            );
          })}
        </div>
      </form>

      {/* Current Admins List */}
      <div className="bg-white rounded-2xl border border-[#E7E5E0] overflow-hidden shadow-2xs">
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-black text-[#141210]">Current Admin Team</h2>
            <p className="text-[11px] text-stone-500 font-medium">
              Toggle permission pills to update access instantly.
            </p>
          </div>
          <span className="text-xs font-bold text-stone-500 tabular-nums">
            {members.length} member{members.length === 1 ? "" : "s"}
          </span>
        </div>

        <div className="divide-y divide-stone-100">
          {loading && (
            <div className="p-8 text-center text-xs text-stone-400 font-semibold">
              Loading team members…
            </div>
          )}

          {!loading &&
            members.map((m) => (
              <div
                key={m.id}
                className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#141210] text-amber-400 font-black text-sm flex items-center justify-center shrink-0 overflow-hidden">
                    {m.profile_photo ? (
                      <img src={m.profile_photo} alt={m.name} className="w-full h-full object-cover" />
                    ) : (
                      (m.name || "A").charAt(0).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-black text-[#141210] truncate">{m.name}</span>
                      {m.is_super_admin && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#141210] text-amber-400 text-[9.5px] font-black uppercase tracking-wider shrink-0">
                          <ShieldCheck className="w-2.5 h-2.5" />
                          Owner
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-stone-500 truncate">{m.email || m.phone || "—"}</p>
                  </div>
                </div>

                <div className="flex items-center flex-wrap gap-1.5">
                  {m.is_super_admin ? (
                    <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-[#92400E] text-[11px] font-bold">
                      Full Access (All Sections + Team Management)
                    </span>
                  ) : (
                    <>
                      {availablePerms.map((perm) => {
                        const active = m.permissions.includes(perm.key);
                        return (
                          <button
                            key={perm.key}
                            type="button"
                            disabled={savingId === m.id}
                            onClick={() => void toggleMemberPerm(m, perm.key)}
                            className={cn(
                              "px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer disabled:opacity-50",
                              active
                                ? "bg-[#141210] text-amber-400 border-[#141210]"
                                : "bg-[#FAF8F4] text-stone-500 border-[#E7E5E0] hover:border-stone-300"
                            )}
                          >
                            {perm.label}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        disabled={savingId === m.id}
                        onClick={() => void handleRevoke(m)}
                        title="Revoke all admin access"
                        className="ml-1 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Revoke</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
        </div>
      </div>
    </AdminShell>
  );
}
