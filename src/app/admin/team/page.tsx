"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  adminService,
  AdminPermissionDef,
  AdminTeamCandidate,
  AdminTeamMember,
} from "@/services/adminService";
import {
  AlertCircle,
  CheckCircle2,
  Mail,
  Search,
  ShieldPlus,
  Trash2,
  X,
} from "lucide-react";
import { ShieldCheck } from "@/components/icons/SolarIcons";
import { cn } from "@/lib/utils";

function GoogleMiniIcon() {
  return (
    <svg className="w-3 h-3 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z" />
      <path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z" />
      <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function WhatsAppMiniIcon() {
  return (
    <svg className="w-3 h-3 shrink-0" viewBox="0 0 32 32" aria-hidden="true">
      <path fill="#25D366" d="M16 3C8.82 3 3 8.82 3 16c0 2.3.6 4.55 1.74 6.53L3 29l6.65-1.74A12.94 12.94 0 0 0 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3z" />
      <path fill="#FFFFFF" d="M22.5 19.35c-.3-.15-1.77-.87-2.05-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.95 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.05 1.02-1.05 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35z" />
    </svg>
  );
}

export default function AdminTeamPage() {
  const [members, setMembers] = useState<AdminTeamMember[]>([]);
  const [availablePerms, setAvailablePerms] = useState<AdminPermissionDef[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Live auto-search state (supports Name, Email, OR WhatsApp phone!)
  const [query, setQuery] = useState("");
  const [candidates, setCandidates] = useState<AdminTeamCandidate[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<AdminTeamCandidate | null>(null);
  const [selectedPerms, setSelectedPerms] = useState<string[]>(["overview", "users"]);
  const [submitting, setSubmitting] = useState(false);
  const [savingId, setSavingId] = useState<number | null>(null);

  const searchBoxRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Close autocomplete on outside click
  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  // Debounced live autocomplete search (name, email, or WhatsApp number)
  useEffect(() => {
    if (selectedUser) return;
    const trimmed = query.trim();
    if (trimmed.length < 1) {
      setCandidates([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const t = window.setTimeout(async () => {
      try {
        const items = await adminService.searchTeamCandidates(trimmed);
        setCandidates(items);
        setIsDropdownOpen(true);
      } catch {
        setCandidates([]);
      } finally {
        setIsSearching(false);
      }
    }, 200);

    return () => window.clearTimeout(t);
  }, [query, selectedUser]);

  const toggleNewPerm = (key: string) => {
    setSelectedPerms((prev) =>
      prev.includes(key) ? prev.filter((p) => p !== key) : [...prev, key]
    );
  };

  const handleGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setToast(null);

    if (!selectedUser && !query.trim()) {
      setError("Search and select a user (by name, email, or WhatsApp number).");
      return;
    }
    if (selectedPerms.length === 0) {
      setError("Select at least one section permission.");
      return;
    }

    setSubmitting(true);
    try {
      await adminService.grantTeamMember(
        selectedUser
          ? { user_id: selectedUser.id, permissions: selectedPerms }
          : { email: query.trim().toLowerCase(), permissions: selectedPerms }
      );
      setSelectedUser(null);
      setQuery("");
      setCandidates([]);
      setIsDropdownOpen(false);
      setSelectedPerms(["overview", "users"]);
      setToast("Admin access granted successfully.");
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
    setToast(null);
    try {
      await adminService.updateTeamMember(member.id, next);
      setMembers((prev) =>
        prev.map((m) => (m.id === member.id ? { ...m, permissions: next } : m))
      );
      setToast(`Updated permissions for ${member.name}.`);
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
    setToast(null);
    try {
      await adminService.revokeTeamMember(member.id);
      setMembers((prev) => prev.filter((m) => m.id !== member.id));
      setToast(`Admin access revoked from ${member.name}.`);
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
      subtitle="Search any registered user by name, email, or WhatsApp number to delegate Admin Panel sections."
    >
      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Grant Access Card with Live Auto-Search */}
      <form
        onSubmit={handleGrant}
        className="bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-2xs space-y-4 overflow-visible"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200/80 text-[#B45309] flex items-center justify-center shrink-0">
            <ShieldPlus className="w-4.5 h-4.5" />
          </div>
          <div>
            <h2 className="text-sm font-black text-[#141210]">Add Team Admin</h2>
            <p className="text-[11px] text-stone-500 font-medium">
              Works for Email, Google &amp; WhatsApp-only accounts — just search and select.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div ref={searchBoxRef} className="relative flex-1">
            {selectedUser ? (
              <div className="min-h-[42px] px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-300 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-7 h-7 rounded-full bg-[#141210] text-amber-400 font-black text-xs flex items-center justify-center shrink-0 overflow-hidden">
                    {selectedUser.profile_photo ? (
                      <img src={selectedUser.profile_photo} alt={selectedUser.name} className="w-full h-full object-cover" />
                    ) : (
                      (selectedUser.name || "U").charAt(0).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#141210] truncate">{selectedUser.name}</p>
                    <p className="text-[10.5px] text-stone-600 truncate">
                      {selectedUser.email || (selectedUser.phone ? `+${selectedUser.phone.replace(/^\+/, "")}` : "—")}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedUser(null);
                    setQuery("");
                    setCandidates([]);
                  }}
                  aria-label="Clear selected user"
                  className="w-6 h-6 rounded-full hover:bg-amber-200/70 flex items-center justify-center text-stone-600 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <>
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onFocus={() => candidates.length > 0 && setIsDropdownOpen(true)}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setError(null);
                  }}
                  placeholder="Search by name, email, or WhatsApp number..."
                  className="w-full h-[42px] pl-9 pr-9 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-semibold text-[#141210] placeholder:text-stone-400 focus:outline-none focus:border-[#B45309] focus:bg-white transition-colors"
                />
                {isSearching && (
                  <span className="w-3.5 h-3.5 border-2 border-amber-500/30 border-t-[#B45309] rounded-full animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
                )}

                {isDropdownOpen && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-40 bg-white rounded-2xl border border-[#E7E5E0] shadow-[0_18px_40px_-10px_rgba(20,18,16,0.18)] overflow-hidden max-h-64 overflow-y-auto">
                    {candidates.length === 0 && !isSearching ? (
                      <div className="px-4 py-4 text-center text-xs text-stone-400 font-semibold">
                        No registered user found for &ldquo;{query.trim()}&rdquo;
                      </div>
                    ) : (
                      candidates.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => {
                            setSelectedUser(u);
                            setQuery("");
                            setIsDropdownOpen(false);
                          }}
                          className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-amber-50/70 transition-colors cursor-pointer border-b border-stone-100 last:border-0"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-full bg-[#141210] text-amber-400 font-black text-xs flex items-center justify-center shrink-0 overflow-hidden">
                              {u.profile_photo ? (
                                <img src={u.profile_photo} alt={u.name} className="w-full h-full object-cover" />
                              ) : (
                                (u.name || "U").charAt(0).toUpperCase()
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold text-[#141210] truncate">{u.name}</p>
                              <p className="text-[11px] text-stone-500 truncate">
                                {u.email || (u.phone ? `+${u.phone.replace(/^\+/, "")}` : "—")}
                                {u.email && u.phone ? ` · +${u.phone.replace(/^\+/, "")}` : ""}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {u.is_google_linked && <GoogleMiniIcon />}
                            {u.phone && <WhatsAppMiniIcon />}
                            {!u.is_google_linked && u.email && <Mail className="w-3 h-3 text-[#B45309]" />}
                            {u.already_admin && (
                              <span className="ml-1 px-1.5 py-0.5 rounded bg-amber-100 text-[#92400E] text-[9.5px] font-bold">
                                Admin
                              </span>
                            )}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting || (!selectedUser && !query.trim())}
            className="h-[42px] px-5 rounded-xl bg-[#141210] hover:bg-[#292524] text-white text-xs font-bold cursor-pointer disabled:opacity-50 shrink-0"
          >
            {submitting ? "Granting..." : "Grant Access"}
          </button>
        </div>

        {/* Permission Checkboxes */}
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
                  <div className="w-10 h-10 rounded-full bg-[#141210] text-amber-400 font-black text-sm flex items-center justify-center shrink-0 overflow-hidden ring-2 ring-[#E7E5E0]">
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
                    <p className="text-xs text-stone-500 truncate">
                      {m.email || (m.phone ? `+${m.phone.replace(/^\+/, "")}` : "—")}
                      {m.email && m.phone ? ` · +${m.phone.replace(/^\+/, "")}` : ""}
                    </p>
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

      {/* Floating Toast Notification (bottom-right on desktop, bottom-center on mobile) */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 left-5 sm:left-auto z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[#141210] text-white border border-stone-800 shadow-[0_12px_32px_-8px_rgba(20,18,16,0.35)] text-xs font-semibold"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </AdminShell>
  );
}
