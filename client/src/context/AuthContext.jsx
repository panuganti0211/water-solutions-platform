import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  AdminLoginUrl,
  AdminLogoutUrl,
  AdminProfileUrl,
  apiClient,
  setStoredAdminToken,
} from "../ApiConfig";

const AuthContext = createContext(undefined);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    try {
      const res = await apiClient.get(AdminProfileUrl);
      setAdmin(res.data.data);
    } catch {
      setAdmin(null);
      setStoredAdminToken(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = useCallback(async (email, password) => {
    const res = await apiClient.post(AdminLoginUrl, { email, password });
    const result = res.data.data;
    setStoredAdminToken(result.token);
    setAdmin(result.admin);
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiClient.post(AdminLogoutUrl);
    } finally {
      setStoredAdminToken(null);
      setAdmin(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ admin, loading, login, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
