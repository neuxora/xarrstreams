"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  Bookmark,
  ChevronLeft,
  Database,
  Eye,
  EyeOff,
  Loader2,
  RefreshCw,
  Search,
  Server,
  Shield,
  ShieldOff,
  Trash2,
  Users,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/components/layout/LanguageProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getTierProgress } from "@/lib/gamification";

interface AdminUserRow {
  id: string;
  email: string;
  name: string | null;
  username: string | null;
  image: string | null;
  xp: number;
  dailyXp: number;
  streakDays: number;
  role: string;
  isSuperAdmin: boolean;
  isPublic: boolean;
  unlockedBadgesCount: number;
  createdAt: number;
  updatedAt: number;
}

interface AdminXpEventRow {
  id: string;
  userId: string;
  userName: string;
  eventType: string;
  amount: number;
  label: string;
  createdAt: number;
}

interface AdminOverviewData {
  stats: {
    totalUsers: number;
    activeToday: number;
    totalXp: number;
    totalMyListItems: number;
    totalContinueWatching: number;
    totalXpEvents: number;
  };
  users: AdminUserRow[];
  events: AdminXpEventRow[];
  system: {
    dbConnected: boolean;
    googleOauthConfigured: boolean;
    tmdbConfigured: boolean;
    adminEmailsCount: number;
    activeServers: string[];
  };
}

export function AdminDashboardClient({
  currentUserId,
}: {
  currentUserId: string;
}) {
  const { t } = useI18n();
  const [data, setData] = React.useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");

  const [xpTarget, setXpTarget] = React.useState<AdminUserRow | null>(null);
  const [xpDelta, setXpDelta] = React.useState("100");
  const [xpReason, setXpReason] = React.useState("Admin bonus");
  const [submitting, setSubmitting] = React.useState(false);

  const [deleteTarget, setDeleteTarget] = React.useState<AdminUserRow | null>(
    null
  );

  const loadOverview = React.useCallback(async (queryText = "") => {
    setLoading(true);
    try {
      const qs = queryText.trim()
        ? `?q=${encodeURIComponent(queryText.trim())}`
        : "";
      const res = await fetch(`/api/admin/overview${qs}`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as AdminOverviewData;
      setData(json);
    } catch {
      toast.error("Failed to load admin overview");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadOverview(search);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search, loadOverview]);

  const handleApplyXp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!xpTarget) return;
    const parsedDelta = Number(xpDelta);
    if (!Number.isInteger(parsedDelta) || parsedDelta === 0) {
      toast.error("Enter a non-zero integer XP change");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/users/${xpTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          xpDelta: parsedDelta,
          reason: xpReason.trim() || "Admin adjustment",
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(json.error || "Unable to adjust XP");
        return;
      }
      toast.success(t.admin.updatedSuccess);
      setXpTarget(null);
      await loadOverview(search);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePatchUser = async (
    target: AdminUserRow,
    patch: { role?: "user" | "admin"; isPublic?: boolean }
  ) => {
    const res = await fetch(`/api/admin/users/${target.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      toast.error(json.error || "Update failed");
      return;
    }
    toast.success(t.admin.updatedSuccess);
    await loadOverview(search);
  };

  const handleDeleteUser = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/users/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(json.error || "Delete failed");
        return;
      }
      toast.success(t.admin.deletedSuccess);
      setDeleteTarget(null);
      await loadOverview(search);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 pb-24 pt-24 sm:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1.5">
          <Link
            href="/profile"
            prefetch={false}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A1A1AA] hover:text-[#FAFAFA]"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {t.admin.backToProfile}
          </Link>
          <div className="flex items-center gap-2.5">
            <Shield className="h-6 w-6 text-[#E11D48]" aria-hidden="true" />
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#FAFAFA] sm:text-3xl">
              {t.admin.title}
            </h1>
          </div>
          <p className="text-xs text-[#A1A1AA] sm:text-sm">
            {t.admin.subtitle}
          </p>
        </div>

        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={() => void loadOverview(search)}
          disabled={loading}
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          {t.admin.refresh}
        </Button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/[0.08] bg-[#121215] p-5">
          <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
            <Users className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
            <span>{t.admin.kpiUsers}</span>
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[#FAFAFA] tabular-nums">
            {data ? data.stats.totalUsers.toLocaleString() : "—"}
          </p>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#121215] p-5">
          <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
            <Activity className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
            <span>{t.admin.kpiActiveToday}</span>
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[#FAFAFA] tabular-nums">
            {data ? data.stats.activeToday.toLocaleString() : "—"}
          </p>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#121215] p-5">
          <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
            <Zap className="h-4 w-4 text-[#FACC15]" aria-hidden="true" />
            <span>{t.admin.kpiTotalXp}</span>
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[#FAFAFA] tabular-nums">
            {data ? data.stats.totalXp.toLocaleString() : "—"}
          </p>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#121215] p-5">
          <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
            <Bookmark className="h-4 w-4 text-[#E11D48]" aria-hidden="true" />
            <span>{t.admin.kpiSavedItems}</span>
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[#FAFAFA] tabular-nums">
            {data ? data.stats.totalMyListItems.toLocaleString() : "—"}
          </p>
        </div>
      </div>

      <Tabs defaultValue="users" className="space-y-5">
        <TabsList className="flex-wrap">
          <TabsTrigger value="users">{t.admin.tabUsers}</TabsTrigger>
          <TabsTrigger value="activity">{t.admin.tabActivity}</TabsTrigger>
          <TabsTrigger value="system">{t.admin.tabSystem}</TabsTrigger>
        </TabsList>

        {/* Tab 1: Users */}
        <TabsContent value="users" className="space-y-4">
          <div className="relative max-w-md">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.admin.searchPlaceholder}
              aria-label={t.admin.searchPlaceholder}
              className="h-10 w-full rounded-xl border border-white/10 bg-[#121215] pl-10 pr-4 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none focus:ring-2 focus:ring-[#F7F4EF]"
            />
          </div>

          {loading && !data ? (
            <div className="flex h-48 items-center justify-center rounded-2xl border border-white/[0.08] bg-[#121215]">
              <Loader2 className="h-6 w-6 animate-spin text-[#A1A1AA]" />
            </div>
          ) : !data || data.users.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[#121215] p-10 text-center text-sm text-[#A1A1AA]">
              {t.admin.noUsersFound}
            </div>
          ) : (
            <div className="space-y-3">
              {data.users.map((u) => {
                const progress = getTierProgress(u.xp);
                const isEffectiveAdmin = u.isSuperAdmin || u.role === "admin";
                return (
                  <div
                    key={u.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#121215] p-4 lg:flex-row lg:items-center"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#09090B] text-sm font-bold text-[#FAFAFA]"
                        style={{ boxShadow: `0 0 0 2px ${progress.tier.color}` }}
                      >
                        {u.image ? (
                          <img
                            src={u.image}
                            alt={u.name || u.email}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          (u.name || u.email)[0]?.toUpperCase() || "U"
                        )}
                      </div>

                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-semibold text-[#FAFAFA]">
                            {u.name || u.username || u.email}
                          </span>
                          <Badge
                            variant={isEffectiveAdmin ? "live" : "muted"}
                            className="text-[10px]"
                          >
                            {isEffectiveAdmin
                              ? t.admin.roleAdmin
                              : t.admin.roleUser}
                          </Badge>
                          <Badge variant="warm" className="text-[10px]">
                            Lv.{progress.level} · {progress.tier.name}
                          </Badge>
                        </div>
                        <p className="truncate text-xs text-[#A1A1AA] tabular-nums">
                          {u.email}
                          {u.username ? ` · @${u.username}` : ""} ·{" "}
                          {u.xp.toLocaleString()} XP · {u.streakDays}d ·{" "}
                          {u.unlockedBadgesCount}/12 badges
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setXpTarget(u);
                          setXpDelta("100");
                          setXpReason("Admin bonus");
                        }}
                      >
                        <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                        {t.admin.adjustXp}
                      </Button>

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          void handlePatchUser(u, { isPublic: !u.isPublic })
                        }
                      >
                        {u.isPublic ? (
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {u.isPublic ? t.admin.publicLabel : t.admin.privateLabel}
                      </Button>

                      {!u.isSuperAdmin && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            void handlePatchUser(u, {
                              role: u.role === "admin" ? "user" : "admin",
                            })
                          }
                        >
                          {u.role === "admin" ? (
                            <ShieldOff
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          ) : (
                            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          {u.role === "admin"
                            ? t.admin.revokeAdmin
                            : t.admin.makeAdmin}
                        </Button>
                      )}

                      {!u.isSuperAdmin && u.id !== currentUserId && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setDeleteTarget(u)}
                        >
                          <Trash2
                            className="h-3.5 w-3.5 text-[#FDA4AF]"
                            aria-hidden="true"
                          />
                          {t.admin.deleteUser}
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* Tab 2: Global XP Activity */}
        <TabsContent value="activity">
          <div className="rounded-2xl border border-white/[0.08] bg-[#121215] p-6">
            {!data || data.events.length === 0 ? (
              <p className="text-sm text-[#A1A1AA]">{t.admin.noActivity}</p>
            ) : (
              <ul className="space-y-2.5">
                {data.events.map((ev) => (
                  <li
                    key={ev.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#09090B]/70 px-4 py-3 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-medium text-[#FAFAFA]">
                        {ev.userName} ·{" "}
                        <span className="text-[#A1A1AA]">
                          {ev.label || ev.eventType}
                        </span>
                      </p>
                      <p className="text-[11px] text-[#71717A]">
                        {ev.eventType}
                      </p>
                    </div>
                    <span
                      className={`font-semibold tabular-nums ${
                        ev.amount >= 0 ? "text-[#34D399]" : "text-[#FDA4AF]"
                      }`}
                    >
                      {ev.amount >= 0 ? `+${ev.amount}` : ev.amount} XP
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </TabsContent>

        {/* Tab 3: System Status */}
        <TabsContent value="system">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-white/[0.08] bg-[#121215] p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
                <Database className="h-4 w-4 text-[#38BDF8]" />
                <span>Neon Postgres</span>
              </div>
              <Badge variant={data?.system.dbConnected ? "new" : "live"}>
                {data?.system.dbConnected
                  ? t.admin.systemHealthy
                  : t.admin.systemMissing}
              </Badge>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#121215] p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
                <Shield className="h-4 w-4 text-[#34D399]" />
                <span>Google OAuth</span>
              </div>
              <Badge
                variant={data?.system.googleOauthConfigured ? "new" : "live"}
              >
                {data?.system.googleOauthConfigured
                  ? t.admin.systemHealthy
                  : t.admin.systemMissing}
              </Badge>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#121215] p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
                <Activity className="h-4 w-4 text-[#FACC15]" />
                <span>TMDB API</span>
              </div>
              <Badge variant={data?.system.tmdbConfigured ? "new" : "live"}>
                {data?.system.tmdbConfigured
                  ? t.admin.systemHealthy
                  : t.admin.systemMissing}
              </Badge>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#121215] p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
                <Server className="h-4 w-4 text-[#E11D48]" />
                <span>Player Servers</span>
              </div>
              <p className="text-xs font-medium text-[#FAFAFA]">
                {data?.system.activeServers.join(" · ") ||
                  "BingeAPI · Vidly · 1337Embed"}
              </p>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Adjust XP Dialog */}
      <Dialog
        open={Boolean(xpTarget)}
        onOpenChange={(open) => {
          if (!open) setXpTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {t.admin.adjustXp} — {xpTarget?.name || xpTarget?.email}
            </DialogTitle>
            <DialogDescription>{t.admin.adjustXpDesc}</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleApplyXp} className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {["100", "500", "1000", "-100"].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setXpDelta(preset)}
                  className="min-h-[34px] cursor-pointer rounded-lg border border-white/10 bg-[#09090B] px-3 text-xs font-medium text-[#FAFAFA] hover:border-white/25"
                >
                  {preset.startsWith("-") ? preset : `+${preset}`} XP
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-xp-delta"
                className="text-xs font-medium text-[#A1A1AA]"
              >
                {t.admin.xpDeltaLabel}
              </label>
              <input
                id="admin-xp-delta"
                type="number"
                value={xpDelta}
                onChange={(e) => setXpDelta(e.target.value)}
                className="h-10 w-full rounded-xl border border-white/10 bg-[#09090B] px-3.5 text-sm text-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#F7F4EF]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-xp-reason"
                className="text-xs font-medium text-[#A1A1AA]"
              >
                {t.admin.reasonLabel}
              </label>
              <input
                id="admin-xp-reason"
                type="text"
                maxLength={120}
                value={xpReason}
                onChange={(e) => setXpReason(e.target.value)}
                className="h-10 w-full rounded-xl border border-white/10 bg-[#09090B] px-3.5 text-sm text-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#F7F4EF]"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setXpTarget(null)}
              >
                {t.admin.cancel}
              </Button>
              <Button type="submit" size="sm" disabled={submitting}>
                {t.admin.applyXp}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete User Confirmation Dialog */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t.admin.confirmDeleteTitle}</DialogTitle>
            <DialogDescription>
              {t.admin.confirmDeleteDesc} ({deleteTarget?.email})
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDeleteTarget(null)}
            >
              {t.admin.cancel}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={submitting}
              onClick={() => void handleDeleteUser()}
            >
              {t.admin.deleteUser}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
