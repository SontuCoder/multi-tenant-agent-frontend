import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

import { tokenManager } from "./token-manager";

const api = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_BASE_URL,
    withCredentials: true,
    headers: {
        "Content-Type": "application/json",
    },
});

let refreshPromise: Promise<string | null> | null = null;

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    const token = tokenManager.getAccessToken();

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

api.interceptors.response.use(
    (response) => response,

    async (error: AxiosError) => {
        const originalRequest = error.config as
            | (InternalAxiosRequestConfig & {
                  _retry?: boolean;
              })
            | undefined;

        if (
            error.response?.status !== 401 ||
            !originalRequest ||
            originalRequest._retry ||
            originalRequest.url?.includes("/api/auth/refresh") ||
            originalRequest.url?.includes("/api/auth/login")
        ) {
            return Promise.reject(error);
        }

        originalRequest._retry = true;

        if (!refreshPromise) {
            refreshPromise = axios
                .post(
                    `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth/refresh`,
                    {},
                    { withCredentials: true },
                )
                .then((response) => {
                    const token = response.data.access_token as string;
                    tokenManager.setAccessToken(token);
                    return token;
                })
                .catch(() => {
                    tokenManager.clearAccessToken();
                    return null;
                })
                .finally(() => {
                    refreshPromise = null;
                });
        }

        const newToken = await refreshPromise;

        if (!newToken) {
            tokenManager.clearAccessToken();
            return Promise.reject(error);
        }

        originalRequest.headers.Authorization = `Bearer ${newToken}`;

        return api(originalRequest);
    },
);

export default api;
