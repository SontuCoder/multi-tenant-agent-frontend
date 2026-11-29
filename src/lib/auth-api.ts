import api from "./api";
import { tokenManager } from "./token-manager";

import {
    AuthResponse,
    LoginRequest,
    RegisterRequest,
    User,
} from "@/types/auth";

export const authApi = {
    async register(data: RegisterRequest) {
        const response = await api.post("/api/auth/registration", data);

        return response.data;
    },

    async login(data: LoginRequest) {
        const response = await api.post<AuthResponse>("/api/auth/login", data);

        tokenManager.setAccessToken(response.data.access_token);

        return response.data;
    },

    async verifyEmail(data: { token: string }) {
        const response = await api.post("/api/auth/verify-email", data);

        return response.data;
    },

    async resendVerification(data: { email: string }) {
        const response = await api.post("/api/auth/resend-verification", data);

        return response.data;
    },

    async refresh() {
        const response = await api.post<AuthResponse>("/api/auth/refresh", {});

        tokenManager.setAccessToken(response.data.access_token);

        return response.data;
    },

    async getMe() {
        const response = await api.get<User>("/api/auth/me");

        return response.data;
    },

    async logout() {
        try {
            await api.post("/api/auth/logout");
        } finally {
            tokenManager.clearAccessToken();
        }
    },

    async logoutAll() {
        try {
            await api.post("/api/auth/logout-all");
        } finally {
            tokenManager.clearAccessToken();
        }
    },

    async forgotPassword(data: { email: string }) {
        const response = await api.post("/api/auth/forgot-password", data);

        return response.data;
    },

    async resetPassword(data: { token: string; new_password: string }) {
        const response = await api.post("/api/auth/reset-password", data);

        return response.data;
    },
};
