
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
  authApi,
  ApiError,
  setAccessToken,
  getAccessToken,
  restoreSession,
  tenantApi
} from "@/lib/api";

import type {
  AuthUser,
  TenantMembership,
  SelectedTenantDetails
} from "@/lib/types";

const TENANT_ID_KEY = "mt_active_tenant_id";

type AuthStatus = "loading" | "unauthenticated" | "authenticated";

interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  tenants: TenantMembership[];
  activeTenant: TenantMembership | null;
  activeTenantId: string | null;
  accessToken: string | null;
  error: string | null;
  selectedTenantDetails: SelectedTenantDetails | null;
  refreshSelectedTenantDetails: (tenantId: string) => Promise<SelectedTenantDetails>;
  login: (email: string, password: string) => Promise<void>;
  refreshMe: () => Promise<AuthUser>;
  chooseTenant: (tenantId: string) => Promise<void>;
  setTenantMemberships: (tenants: TenantMembership[]) => void;
  refreshTenants: () => Promise<TenantMembership[]>;
  clearActiveTenant: () => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function getSavedTenantId(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TENANT_ID_KEY);
}

function clearStoredAuth() {
  localStorage.removeItem(TENANT_ID_KEY);
}

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [tenants, setTenants] = useState<TenantMembership[]>([]);
  const [activeTenantId, setActiveTenantId] = useState<string | null>(null);
  const [accessToken, setAccessTokenState] = useState<string | null>(
    getAccessToken()
  );
  const [selectedTenantDetails, setSelectedTenantDetails] = useState<SelectedTenantDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  

  // Resolve the selected tenant from the separately loaded memberships.
  const activeTenant = useMemo(
    () =>
      tenants.find((tenant) => tenant.tenant_id === activeTenantId) ?? null,
    [tenants, activeTenantId]
  );

  // Keep API client's token and React state synchronized.
  const updateAccessToken = useCallback((token: string | null) => {
    setAccessToken(token);
    setAccessTokenState(token);
  }, []);

  // Update user profile only. /api/auth/me does not return tenants.
  const applyMe = useCallback((data: AuthUser) => {
    setUser(data);
  }, []);

  // Load tenant memberships from the tenant-list API.
  // Call this after fetching memberships in your tenant page.
  const setTenantMemberships = useCallback(
    (tenantList: TenantMembership[]) => {
      setTenants(tenantList);

      const savedId = getSavedTenantId();

      if (savedId) {
        const exists = tenantList.some(
          (tenant) => tenant.tenant_id === savedId
        );

        if (exists) {
          setActiveTenantId(savedId);
        } else {
          // Don't keep a tenant selection the user no longer belongs to.
          localStorage.removeItem(TENANT_ID_KEY);
          setActiveTenantId(null);
        }
      } else {
      setActiveTenantId(null);
    }
    },
    []
  );

  // Fetch tenant memberships for the authenticated user.
  const loadMyTenants = useCallback(async () => {
    const tenantList = await tenantApi.getMyTenants();
  
    setTenantMemberships(tenantList);
  
    return tenantList;
  }, [setTenantMemberships]);

  // Reset frontend authentication state.
  const resetAuthState = useCallback(() => {
    updateAccessToken(null);
    clearStoredAuth();

    setUser(null);
    setTenants([]);
    setActiveTenantId(null);
    setError(null);
    setStatus("unauthenticated");
  }, [updateAccessToken]);

  // Restore session after browser reload.
useEffect(() => {
  let mounted = true;

  async function bootstrap() {
    try {
      // 1. Restore access token using the HttpOnly refresh cookie.
      const token = await restoreSession();

      if (!mounted) return;

      updateAccessToken(token);

      // 2. Restore authenticated user profile.
      const data = await authApi.me();

      if (!mounted) return;

      applyMe(data);

      // 3. Load tenant memberships.
      const tenantList = await loadMyTenants();

      if (!mounted) return;

      // 4. Restore previously selected tenant.
      const savedTenantId = getSavedTenantId();

      if (
        savedTenantId &&
        tenantList.some(
          (tenant) => tenant.tenant_id === savedTenantId
        )
      ) {
        // 5. Fetch selected tenant details, including projects.
        const selectedDetails =
          await tenantApi.selectTenant(savedTenantId);

        if (!mounted) return;

        setSelectedTenantDetails(selectedDetails);
      }

      // 6. Mark authentication as complete.
      setStatus("authenticated");

    } catch (cause) {
      if (!mounted) return;

      resetAuthState();

      setError(
        cause instanceof Error
          ? cause.message
          : "Session could not be restored."
      );
    }
  }

  void bootstrap();

  return () => {
    mounted = false;
  };
}, [
  applyMe,
  loadMyTenants,
  updateAccessToken,
  resetAuthState,
]);

  // Listen for global session expiration.
  useEffect(() => {
    function handleSessionExpired() {
      resetAuthState();
    }

    window.addEventListener(
      "auth:session-expired",
      handleSessionExpired
    );

    return () => {
      window.removeEventListener(
        "auth:session-expired",
        handleSessionExpired
      );
    };
  }, [resetAuthState]);

  // Login.
  const login = useCallback(
    async (email: string, password: string) => {
      setError(null);

      updateAccessToken(null);
      clearStoredAuth();

      setUser(null);
      setTenants([]);
      setActiveTenantId(null);

      try {
        const result = await authApi.login(email, password);

        if (!result.access_token) {
          throw new Error(
            "Login response did not include an access token."
          );
        }

        updateAccessToken(result.access_token);

        const data = await authApi.me();
        applyMe(data);
        await loadMyTenants();
        setStatus("authenticated");
      } catch (cause) {
        resetAuthState();

        setError(
          cause instanceof Error
            ? cause.message
            : "Login failed."
        );

        throw cause;
      }
    },
    [applyMe, loadMyTenants, resetAuthState, updateAccessToken]
  );

  // Refresh user profile.
  const refreshMe = useCallback(async () => {
    try {
      if (!getAccessToken()) {
        const token = await restoreSession();
        updateAccessToken(token);
      }

      const data = await authApi.me();

      applyMe(data);

      setStatus("authenticated");

      return data;
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        resetAuthState();
      }

      throw cause;
    }
  }, [applyMe, resetAuthState, updateAccessToken]);

  // Select a tenant.
const chooseTenant = useCallback(
  async (tenantId: string) => {
    const membership = tenants.find(
      (tenant) => tenant.tenant_id === tenantId
    );

    if (!membership) {
      throw new Error("You are not a member of this tenant.");
    }

    if (!getAccessToken()) {
      throw new ApiError("Authentication required.", 401);
    }

    const result = await tenantApi.selectTenant(tenantId);

    setSelectedTenantDetails(result);

    localStorage.setItem(TENANT_ID_KEY, tenantId);
    setActiveTenantId(tenantId);
    setStatus("authenticated");
  },
  [tenants]
);
  
  const clearActiveTenant = useCallback(() => {
    localStorage.removeItem(TENANT_ID_KEY);
    setActiveTenantId(null);
    setSelectedTenantDetails(null);
  }, []);

  // Logout.
  const logout = useCallback(() => {
    // Revoke the backend refresh session.
    void authApi.logout().catch(() => {
      // Clear frontend state even if backend is unavailable.
    });

    resetAuthState();
  }, [resetAuthState]);

  const refreshSelectedTenantDetails = useCallback(
  async (tenantId: string) => {
    const result = await tenantApi.selectTenant(tenantId);
    setSelectedTenantDetails(result);
    return result;
  },
  []
);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      tenants,
      activeTenant,
      activeTenantId,
      accessToken,
      error,
      selectedTenantDetails,
      refreshSelectedTenantDetails,
      login,
      refreshMe,
      chooseTenant,
      setTenantMemberships,
      refreshTenants: loadMyTenants,
      clearActiveTenant,
      logout,
    }),
    [
      status,
      user,
      tenants,
      activeTenant,
      activeTenantId,
      accessToken,
      error,
      selectedTenantDetails,
      refreshSelectedTenantDetails,
      login,
      refreshMe,
      chooseTenant,
      setTenantMemberships,
      loadMyTenants,
      clearActiveTenant,
      logout,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider."
    );
  }

  return context;
}
