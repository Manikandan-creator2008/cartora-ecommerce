import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dbAvailable, setDbAvailable] = useState(true);

  const checkHealth = useCallback(async () => {
    try {
      const res = await apiRequest('/health', { cache: 'no-store' });
      const isConnected = res?.data?.database === 'connected';
      setDbAvailable(isConnected);
      return isConnected;
    } catch {
      return false;
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await apiRequest('/api/v1/auth/me');
      setUser(res?.data?.user || null);
      setDbAvailable(true);
      return res?.data?.user || null;
    } catch (err) {
      if (err?.code === 'DB_UNAVAILABLE') {
        setDbAvailable(false);
      }
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function boot() {
      const connected = await checkHealth();
      if (!active) return;
      if (connected) {
        await refreshUser();
      } else {
        setUser(null);
      }
      if (active) setLoading(false);
    }
    boot();
    return () => {
      active = false;
    };
  }, [checkHealth, refreshUser]);

  const registerCustomer = useCallback(async (payload, { isFormData = false } = {}) => {
    const res = await apiRequest('/api/v1/auth/register/customer', {
      method: 'POST',
      body: payload,
      isFormData,
    });
    setDbAvailable(true);
    return res;
  }, []);

  const registerAdmin = useCallback(async (payload, { isFormData = false } = {}) => {
    const res = await apiRequest('/api/v1/auth/register/admin', {
      method: 'POST',
      body: payload,
      isFormData,
    });
    setDbAvailable(true);
    return res;
  }, []);

  const login = useCallback(async ({ email, password, expectedRole }) => {
    const res = await apiRequest('/api/v1/auth/login', {
      method: 'POST',
      body: { email, password, expectedRole },
    });
    const signedInUser = res?.data?.user || null;
    setUser(signedInUser);
    setDbAvailable(true);
    return signedInUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/v1/auth/logout', { method: 'POST' });
    } catch {
      // Even if network hiccups, clear local session view.
    }
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        dbAvailable,
        isAuthenticated: Boolean(user),
        isCustomer: user?.role === 'Customer',
        isAdmin: user?.role === 'Admin',
        setUser,
        refreshUser,
        checkHealth,
        registerCustomer,
        registerAdmin,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
