"use client";

import * as React from "react";
import {
  getLocalProfile,
  STORAGE_SYNC_EVENT,
} from "@/lib/storage";

export interface AuthUserProfile {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  username: string | null;
  bio: string;
  xp: number;
  dailyXp: number;
  streakDays: number;
  equippedBadge: string | null;
  equippedBorder: string | null;
  unlockedBadges: string[];
  role: string;
  isAdmin: boolean;
  isPublic: boolean;
}

export interface AuthXpEventItem {
  id: string;
  eventType: string;
  amount: number;
  label: string;
  createdAt: number;
}

interface AuthContextValue {
  authenticated: boolean;
  configured: boolean;
  loading: boolean;
  user: AuthUserProfile | null;
  events: AuthXpEventItem[];
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue>({
  authenticated: false,
  configured: false,
  loading: false,
  user: null,
  events: [],
  refreshUser: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authenticated, setAuthenticated] = React.useState(false);
  const [configured, setConfigured] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [user, setUser] = React.useState<AuthUserProfile | null>(null);
  const [events, setEvents] = React.useState<AuthXpEventItem[]>([]);
  const syncedGuestRef = React.useRef(false);

  const refreshUser = React.useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        authenticated?: boolean;
        configured?: boolean;
        user?: AuthUserProfile | null;
        events?: AuthXpEventItem[];
      };
      setAuthenticated(Boolean(data.authenticated));
      setConfigured(Boolean(data.configured));
      setUser(data.user ?? null);
      setEvents(Array.isArray(data.events) ? data.events : []);

      if (
        data.authenticated &&
        data.user &&
        !syncedGuestRef.current
      ) {
        const local = getLocalProfile();
        if (local.xp > 0 || local.unlockedBadges.length > 0) {
          syncedGuestRef.current = true;
          await fetch("/api/profile", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              xp: local.xp,
              streakDays: local.streakDays,
              unlockedBadges: local.unlockedBadges,
            }),
          }).catch(() => {});
          const refreshed = await fetch("/api/auth/me", { cache: "no-store" });
          if (refreshed.ok) {
            const next = (await refreshed.json()) as {
              user?: AuthUserProfile | null;
            };
            if (next.user) setUser(next.user);
          }
        }
      }
    } catch {
      // Offline or unconfigured gracefully leaves Guest mode active
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  React.useEffect(() => {
    const handleSync = () => {
      if (authenticated) {
        void refreshUser();
      }
    };
    window.addEventListener(STORAGE_SYNC_EVENT, handleSync);
    return () => window.removeEventListener(STORAGE_SYNC_EVENT, handleSync);
  }, [authenticated, refreshUser]);

  const logout = React.useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    setAuthenticated(false);
    setUser(null);
    setEvents([]);
    syncedGuestRef.current = false;
  }, []);

  const value = React.useMemo(
    () => ({
      authenticated,
      configured,
      loading,
      user,
      events,
      refreshUser,
      logout,
    }),
    [authenticated, configured, loading, user, events, refreshUser, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return React.useContext(AuthContext);
}
