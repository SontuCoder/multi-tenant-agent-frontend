
import type {
  LoginResponse,
  AuthUser,
  SelectedTenantDetails,
  RegisterRequest,
  RegisterResponse,
  VerifyEmailResponse,
  TenantMembership,
  TenantCreateRequest,
  TenantResponse,
  AllTenantUser,
  InviteNewUserRequest,
  KnowledgeBaseCreateRequest, 
  DocumentUploadResponse,
  APITokenResponse,
  APITokenCreated,
  APITokenCreateRequest
} from "@/lib/types";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000"
).replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  details: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

// Access token is stored in memory.
let accessToken: string | null = null;

// Prevent multiple simultaneous refresh requests.
let refreshPromise: Promise<string> | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

export function clearSession() {
  accessToken = null;

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("auth:session-expired"));
  }
}

// Parse API response.
async function parseResponse<T>(response: Response): Promise<T> {
  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      payload?.detail ??
      payload?.message ??
      payload?.error ??
      `Request failed (${response.status})`;

    throw new ApiError(
      typeof message === "string"
        ? message
        : "The request could not be completed.",
      response.status,
      payload
    );
  }

  return payload as T;
}

// Refresh access token using the HttpOnly refresh cookie.
async function refreshAccessToken(): Promise<string> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      let response: Response;

      try {
        response = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
          method: "POST",
          headers: {
            Accept: "application/json",
          },
          credentials: "include",
          cache: "no-store",
        });
      } catch {
        // Do not destroy the session just because the network is unavailable.
        throw new ApiError("Unable to reach the API during token refresh.", 0);
      }

      if (!response.ok) {
        clearSession();

        throw new ApiError(
          "Your session has expired. Please sign in again.",
          response.status
        );
      }

      const data = await parseResponse<{ access_token: string }>(response);

      if (!data?.access_token) {
        clearSession();
        throw new ApiError("Invalid token refresh response.", 500);
      }

      accessToken = data.access_token;

      return data.access_token;
    })().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

// Send one API request.
async function sendRequest<T>(
  path: string,
  init: RequestInit,
  token: string | null
): Promise<T> {
  const headers = new Headers(init.headers);

  headers.set("Accept", "application/json");

  if (
    init.body &&
    !(typeof FormData !== "undefined" && init.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
      credentials: "include",
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      "Unable to reach the API. Check your backend and network connection.",
      0
    );
  }

  return parseResponse<T>(response);
}

// Centralized request handler with automatic refresh.
async function request<T>(
  path: string,
  init: RequestInit = {},
  token?: string,
  options: {
    auth?: boolean;
    retryOnUnauthorized?: boolean;
  } = {}
): Promise<T> {
  const requiresAuth = options.auth ?? true;
  const retryOnUnauthorized = options.retryOnUnauthorized ?? true;

  const currentToken = token ?? (requiresAuth ? accessToken : null);

  try {
    return await sendRequest<T>(path, init, currentToken);
  } catch (error) {
    const isUnauthorized =
      error instanceof ApiError && error.status === 401;

    if (
      !isUnauthorized ||
      !requiresAuth ||
      !retryOnUnauthorized
    ) {
      throw error;
    }

    const newToken = await refreshAccessToken();

    // Retry the original request only once.
    return sendRequest<T>(path, init, newToken);
  }
}

// Centralized authentication APIs.
export const authApi = {
  login(email: string, password: string) {
    return request<LoginResponse>(
      "/api/auth/login",
      {
        method: "POST",
        body: JSON.stringify({ email, password }),
      },
      undefined,
      { auth: false, retryOnUnauthorized: false }
    );
  },

  me(token?: string) {
    return request<AuthUser>(
      "/api/auth/me",
      { method: "GET" },
      token
    );
  },

  registerUser(data: RegisterRequest) {
    return request<RegisterResponse>(
      "/api/auth/registration",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      undefined,
      { auth: false, retryOnUnauthorized: false }
    );
  },

  verifyEmail(token: string) {
    return request<VerifyEmailResponse>(
      "/api/auth/verify-email",
      {
        method: "POST",
        body: JSON.stringify({ token }),
      },
      undefined,
      { auth: false, retryOnUnauthorized: false }
    );
  },

  resendVerification(email: string) {
    return request<VerifyEmailResponse>(
      "/api/auth/resend-verification",
      {
        method: "POST",
        body: JSON.stringify({ email }),
      },
      undefined,
      { auth: false, retryOnUnauthorized: false }
    );
  },

  logout() {
    return request<void>(
      "/api/auth/logout",
      { method: "POST" },
      undefined,
      { retryOnUnauthorized: false }
    );
  },
};

export const tenantApi = {
  getMyTenants() {
    return request<TenantMembership[]>(
      "/api/tenant",
      { method: "GET" }
    );
  },
  createTenant(data: TenantCreateRequest) {
    return request<TenantResponse>(
      "/api/tenant",
      {
        method: "POST",
        body: JSON.stringify(data),
      }
    );
  },

  selectTenant(tenantId: string, token?: string) {
    return request<SelectedTenantDetails>(
      `/api/tenant/${tenantId}/select`,
      {
        method: "GET",
      },
      token
    );
  },

  getTenantUsers(tenantId: string) {
    return request<AllTenantUser[]>(
      `/api/tenant/${tenantId}/users`,
      {
        method: "GET",
      }
    );
  },

  inviteUser(
    tenantId: string,
    data: InviteNewUserRequest
  ) {
    return request<unknown>(
      `/api/tenant/${tenantId}/invite`,
      {
        method: "POST",
        body: JSON.stringify(data),
      }
    );
  },

  deleteTenantMember(tenantId: string, memberId: string) {
    return request<{
      status: string;
      message: string;
    }>(
      `/api/tenant/${tenantId}/delete?member=${encodeURIComponent(memberId)}`,
      {
        method: "DELETE",
      }
    );
  },
};

export const knowledgeApi = {
  // Create a knowledge base / project.
  createKnowledgeBase(data: KnowledgeBaseCreateRequest) {
    return request<unknown>("/api/knowledge-bases", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  // Upload a document.
  uploadDocument(
    tenantId: string,
    knowledgeBaseId: string,
    file: File,
    scenario?: string
  ) {
    const formData = new FormData();
    formData.append("file", file);

    const params = new URLSearchParams();

    if (scenario?.trim()) {
      params.set("scenario", scenario.trim());
    }

    const queryString = params.toString();

    const path =
      `/api/knowledge-bases/${encodeURIComponent(tenantId)}` +
      `/${encodeURIComponent(knowledgeBaseId)}/documents` +
      (queryString ? `?${queryString}` : "");

    return request<DocumentUploadResponse>(path, {
      method: "POST",
      body: formData,
    });
  },

  // Get all documents belonging to a knowledge base.
  getDocuments(
    tenantId: string,
    knowledgeBaseId: string
  ) {
    return request<DocumentUploadResponse[]>(
      `/api/knowledge-bases/${encodeURIComponent(tenantId)}` +
      `/${encodeURIComponent(knowledgeBaseId)}/documents`,
      {
        method: "GET",
      }
    );
  },

  // Process an uploaded document.
  processDocument(
    tenantId: string,
    knowledgeBaseId: string,
    documentId: string
  ) {
    return request<DocumentUploadResponse>(
      `/api/knowledge-bases/${encodeURIComponent(tenantId)}` +
      `/${encodeURIComponent(knowledgeBaseId)}` +
      `/documents/${encodeURIComponent(documentId)}/process`,
      {
        method: "POST",
      }
    );
  },
};

export const agentApi = {

  // create agent token.
  createAgentToken(
    data: APITokenCreateRequest,
    tenant_id: string,
    knowledge_id: string
  ) {
    return request<APITokenCreated>(
      `/api/agent/${encodeURIComponent(tenant_id)}/${encodeURIComponent(knowledge_id)}`,
      {
        method: "POST",
        body: JSON.stringify(data)
      }
    );
  },

  // get agent tokens
  getAgentTokens(   
    tenant_id: string,
    knowledge_id: string
  ){
    return request<APITokenResponse[]>(
      `/api/agent/${encodeURIComponent(tenant_id)}/${encodeURIComponent(knowledge_id)}`,
      {
        method: "GET"
      }
    )
  },

  // Delete agent tokens
  deleteAgentTokens(   
    tenant_id: string,
    knowledge_id: string,
    token_id: string
  ){
    return request<void>(
      `/api/agent/${encodeURIComponent(tenant_id)}/${encodeURIComponent(knowledge_id)}?token_id=${encodeURIComponent(token_id)}`,
      {
        method: "DELETE"
      }
    )
  }

}

// Restore session after browser refresh.
export async function restoreSession(): Promise<string> {
  return refreshAccessToken();
}
