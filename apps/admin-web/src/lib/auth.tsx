"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  apiRequest,
  getStoredAdminToken,
  storeAdminToken,
  type AdminAuthResponse,
  type AdminPermission,
  type PublicAdmin,
} from "./api";

type AdminAuthState = {
  admin: PublicAdmin | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (permission: AdminPermission) => boolean;
  refreshMe: () => Promise<void>;
};

const AdminAuthContext = createContext<AdminAuthState | null>(null);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<PublicAdmin | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    const token = getStoredAdminToken();
    if (!token) {
      setAdmin(null);
      setLoading(false);
      return;
    }
    try {
      const me = await apiRequest<PublicAdmin>("/admin/auth/me");
      setAdmin(me);
    } catch {
      storeAdminToken(null);
      setAdmin(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshMe();
  }, [refreshMe]);

  const login = useCallback(async (email: string, password: string) => {
    const result = await apiRequest<AdminAuthResponse>("/admin/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }, null);
    storeAdminToken(result.tokens.accessToken);
    setAdmin(result.admin);
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest("/admin/auth/logout", { method: "POST" });
    } catch {
      // ignore — clear local session anyway
    }
    storeAdminToken(null);
    setAdmin(null);
  }, []);

  const hasPermission = useCallback(
    (permission: AdminPermission) => Boolean(admin?.permissions.includes(permission)),
    [admin],
  );

  const value = useMemo(
    () => ({ admin, loading, login, logout, hasPermission, refreshMe }),
    [admin, loading, login, logout, hasPermission, refreshMe],
  );

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}

export function useAdminAuth(): AdminAuthState {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error("useAdminAuth must be used within AdminAuthProvider");
  }
  return ctx;
}
