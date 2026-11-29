export interface LoginRequest {
    email: string;
    password: string;
}

export interface RegisterRequest {
    username: string;
    email: string;
    password: string;
}

export interface AuthResponse {
    access_token: string;
    token_type: string;
    expires_in: number;
}

export interface User {
    id: string;
    username: string;
    email: string;
    role: "ADMIN" | "FOLDER_ADMINISTRATOR" | "AI_USER";
    tenant_id: string;
    is_active: boolean;
    is_verified?: boolean;
}

export interface AuthContextType {
    user: User | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    login: (data: LoginRequest) => Promise<void>;
    logout: () => Promise<void>;
    refreshSession: () => Promise<boolean>;
}
