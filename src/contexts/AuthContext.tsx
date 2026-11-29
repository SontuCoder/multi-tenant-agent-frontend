"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
    ReactNode,
} from "react";

import { authApi } from "@/lib/auth-api";
import { tokenManager } from "@/lib/token-manager";

import { AuthContextType, LoginRequest, User } from "@/types/auth";

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    const refreshSession = useCallback(async () => {
        try {
            await authApi.refresh();

            const currentUser = await authApi.getMe();

            setUser(currentUser);

            return true;
        } catch {
            tokenManager.clearAccessToken();
            setUser(null);

            return false;
        }
    }, []);

    const login = async (data: LoginRequest) => {
        await authApi.login(data);

        const currentUser = await authApi.getMe();

        setUser(currentUser);
    };

    const logout = async () => {
        try {
            await authApi.logout();
        } finally {
            setUser(null);
        }
    };

    useEffect(() => {
        let active = true;

        const initialize = async () => {
            try {
                await authApi.refresh();

                const currentUser = await authApi.getMe();

                if (active) {
                    setUser(currentUser);
                }
            } catch {
                tokenManager.clearAccessToken();

                if (active) {
                    setUser(null);
                }
            } finally {
                if (active) {
                    setIsLoading(false);
                }
            }
        };

        initialize();

        return () => {
            active = false;
        };
    }, []);

    return (
        <AuthContext.Provider
            value={{
                user,
                isAuthenticated: Boolean(user),
                isLoading,
                login,
                logout,
                refreshSession,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuthContext() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuthContext must be used inside AuthProvider");
    }

    return context;
}
