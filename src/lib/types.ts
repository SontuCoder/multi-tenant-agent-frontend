export type TenantRole = "admin" | "folder_administrator" | "ai_user";
export const TENANT_ROLE_LABELS: Record<TenantRole, string> = {
  admin: "Admin",
  folder_administrator: "Folder Administrator",
  ai_user: "AI User",
};

export interface TenantMembership {
  tenant_id: string;
  name: string;
  role: TenantRole;
}

export interface AuthUser {
  id: string;
  username: string;
  email: string;
}

export interface LoginResponse {
  status: string,
  message: string,
  access_token: string;
  token_type: string;
  expires_in: number;
  user: AuthUser
}

interface RegisterUser{
  id: string,
  email: string,
  username: string,
  is_email_verified: boolean
}

// POST /api/auth/register
export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
}

export interface RegisterResponse {
  status: string,
  message: string,
  verification_email_sent: boolean,
  user: RegisterUser
}

// POST /api/auth/verify-email
export interface VerifyEmailRequest {
  token: string;
}

export interface VerifyEmailResponse {
  status: string;
  message: string;
}

// POST /api/auth/resend-verification
export interface ResendVerificationRequest {
  email: string;
}

export interface TenantCreateRequest {
  name: string;
}

export interface TenantResponse {
  id: string;
  name: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface TenantUser {
  user_id: string;
  name: string;
}

export interface TenantProject {
  id: string;
  name: string;
  tenant_id: string;
  description: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SelectedTenantDetails {
  tenant_id: string;
  tenant_name: string;
  tenant_relation: TenantRole;
  user: TenantUser;
  projects: TenantProject[];
}

export interface AllTenantUser {
  user_id: string;
  user_name: string;
  user_email: string;
  tenant_role: TenantRole;
}

export interface InviteNewUserRequest {
  email: string;
  access_role: TenantRole;
}

export interface KnowledgeBaseCreateRequest {
  tenant_id: string;
  name: string;
  description: string | null;
  is_active: boolean;
}

export type DocumentStatus = "uploading" | "uploaded" | "processing" | "completed" | "failed"

export const DOCUMENT_STATUS_LABELS : Record<DocumentStatus, string> = {
  uploading : "UPLOADING",
  uploaded : "UPLOADED",
  processing : "PROCESSING",
  completed : "COMPLETED",
  failed : "FAILED",
}

export interface DocumentUploadResponse {
  id: string;
  tenant_id: string;
  knowledge_base_id: string;
  filename: string;
  file_path: string;
  file_type: string;
  file_hash: string;
  scenario: string | null;
  status: DocumentStatus;
  created_at: string;
  updated_at: string;
}


export interface APITokenResponse{
  id: string;
  name: string;
  user_id: string;
  user_name: string;
  user_email: string;
  user_role: TenantRole;
  tenant_id: string;
  knowledge_base_id: string;
  token_prefix: string;
  expires_at: string | null;
  created_at: string;
}

export interface APITokenCreated extends APITokenResponse{
    token: string;
    url: string;
}

export interface APITokenCreateRequest {
  name: string;
}
