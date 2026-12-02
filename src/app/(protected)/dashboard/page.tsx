"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { ChangeEvent } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "@/providers/auth-provider";
import { TENANT_ROLE_LABELS, DOCUMENT_STATUS_LABELS } from "@/lib/types";
import type { AllTenantUser, TenantRole, DocumentUploadResponse, APITokenResponse, APITokenCreated } from "@/lib/types";
import { tenantApi, knowledgeApi, agentApi } from "@/lib/api";
import { Pencil, Trash2, MoreVertical, RefreshCw, FileText, Play, Plus, KeyRound, Copy , X } from "lucide-react";


const TENANT_ID_KEY = "mt_active_tenant_id";

export default function DashboardPage() {
  const { user, activeTenant, selectedTenantDetails, refreshSelectedTenantDetails, refreshMe, logout, clearActiveTenant } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState<AllTenantUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userError, setUserError] = useState<string | null>(null);
  const searchParams = useSearchParams();
  const [openMenuUserId, setOpenMenuUserId] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<AllTenantUser | null>(null);
  const [showAddUser, setShowAddUser] = useState(false);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [menuPosition, setMenuPosition] = useState<{ top: number; left: number; } | null>(null);
  const [userEmail, setUserEmail] = useState("");
  const [userRole, setUserRole] = useState<TenantRole>("ai_user");
  const [invitingUser, setInvitingUser] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [deletingUser, setDeletingUser] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error"; } | null>(null);
  const [showAddProject, setShowAddProject] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [projectActive, setProjectActive] = useState(true);
  const [creatingProject, setCreatingProject] = useState(false);
  const [projectError, setProjectError] = useState<string | null>(null);
  const [activeProjectTab, setActiveProjectTab] = useState<"overview" | "documents" | "ai-tokens">("overview");
  const [documents, setDocuments] = useState<DocumentUploadResponse[]>([]);
  const [loadingDocuments, setLoadingDocuments] = useState(false);
  const [documentsError, setDocumentsError] = useState<string | null>(null);
  const [processingDocumentId, setProcessingDocumentId] = useState<string | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadScenario, setUploadScenario] = useState("");
  const [uploadingDocument, setUploadingDocument] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  // Agent token states
  const [agentTokens, setAgentTokens] = useState<APITokenResponse[]>([]);
  const [loadingAgentTokens, setLoadingAgentTokens] = useState(false);
  const [agentTokenError, setAgentTokenError] = useState<string | null>(null);
  const [showCreateTokenModal, setShowCreateTokenModal] = useState(false);
  const [newTokenName, setNewTokenName] = useState("");
  const [creatingAgentToken, setCreatingAgentToken] = useState(false);
  const [createdToken, setCreatedToken] = useState<APITokenCreated | null>(null);
  const [deletingTokenId, setDeletingTokenId] = useState<string | null>(null);

  const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15 MB
  const ALLOWED_FILE_EXTENSIONS = [".txt", ".pdf", ".docx"];

  const isAdmin = activeTenant?.role === "admin";
  const canAddProject = activeTenant?.role === "admin" || activeTenant?.role === "folder_administrator";

  useEffect(() => {
    const storedTenantId = localStorage.getItem(TENANT_ID_KEY);
    const tenantId = activeTenant?.tenant_id || storedTenantId;

    if (!tenantId) {
      router.replace("/select-tenant");
      return;
    }

    // Check existing URL tenant
    const urlTenantId = searchParams.get("tenant");

    // Update URL if tenant is missing or different
    if (urlTenantId !== tenantId) {
      router.replace(
        `/dashboard?tenant=${encodeURIComponent(tenantId)}`
      );
    }
  }, [activeTenant, router, searchParams]);

  const tenantId = activeTenant?.tenant_id;

  // Fetch all users whenever the active tenant changes
  useEffect(() => {
    const currentTenantId = activeTenant?.tenant_id;

    if (!currentTenantId) {
      setUsers([]);
      return;
    }

    const tenantId = currentTenantId;

    let cancelled = false;

    async function fetchTenantUsers() {
      try {
        setLoadingUsers(true);
        setUserError(null);

        const result = await tenantApi.getTenantUsers(tenantId);

        if (!cancelled) {
          setUsers(result);
        }
      } catch (cause) {
        if (!cancelled) {
          setUserError(
            cause instanceof Error
              ? cause.message
              : "Unable to fetch tenant users."
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingUsers(false);
        }
      }
    }

    fetchTenantUsers();

    return () => {
      cancelled = true;
    };
  }, [activeTenant?.tenant_id]);


  useEffect(() => {
    if (!toast) return;

    const timeout = window.setTimeout(() => {
      setToast(null);
    }, 3500);

    return () => window.clearTimeout(timeout);
  }, [toast]);

  async function handleRefresh() {
    try { await refreshMe(); } catch { /* AuthProvider handles expired sessions. */ }
  }

  function handleSwitchTenant() {
    clearActiveTenant();
    router.push("/select-tenant")
  }


  async function handleSaveUser() {
    const tenantId = activeTenant?.tenant_id;
    const email = userEmail.trim();
    const isEditing = showRoleModal;

    setInviteError(null);

    if (!tenantId) {
      setInviteError("No active tenant selected.");
      return;
    }

    if (!email) {
      setInviteError("Email address is required.");
      return;
    }

    try {
      setInvitingUser(true);

      await tenantApi.inviteUser(tenantId, {
        email,
        access_role: userRole,
      });

      // Close the appropriate popup.
      setShowAddUser(false);
      setShowRoleModal(false);

      // Reset form.
      setUserEmail("");
      setUserRole("ai_user");
      setSelectedUser(null);

      // Success toast.
      setToast({
        message: isEditing
          ? `${email} role updated to ${TENANT_ROLE_LABELS[userRole]}.`
          : `${email} invited as ${TENANT_ROLE_LABELS[userRole]}.`,
        type: "success",
      });

      // Refresh tenant users.
      try {
        const updatedUsers = await tenantApi.getTenantUsers(tenantId);
        setUsers(updatedUsers);
      } catch {
        console.error("User operation succeeded, but list refresh failed.");
      }

    } catch (cause) {
      // Keep popup open when API fails.
      setInviteError(
        cause instanceof Error
          ? cause.message
          : "Unable to save user."
      );
    } finally {
      setInvitingUser(false);
    }
  }

  async function handleDeleteUser() {
    const tenantId = activeTenant?.tenant_id;
    const memberId = selectedUser?.user_id;

    if (!tenantId || !memberId) {
      setToast({
        message: "Unable to identify the tenant or user.",
        type: "error",
      });
      return;
    }

    try {
      setDeletingUser(true);

      await tenantApi.deleteTenantMember(tenantId, memberId);

      setShowDeleteModal(false);
      setSelectedUser(null);

      setToast({
        message: "User deleted successfully.",
        type: "success",
      });

      const updatedUsers = await tenantApi.getTenantUsers(tenantId);
      setUsers(updatedUsers);

    } catch (cause) {
      setToast({
        message:
          cause instanceof Error
            ? cause.message
            : "Unable to delete tenant user.",
        type: "error",
      });
    } finally {
      setDeletingUser(false);
    }
  }

  async function handleCreateProject() {
    const tenantId = activeTenant?.tenant_id;

    if (!tenantId) {
      setProjectError("No active tenant selected.");
      return;
    }

    if (!projectName.trim()) {
      setProjectError("Project name is required.");
      return;
    }

    try {
      setCreatingProject(true);
      setProjectError(null);

      await knowledgeApi.createKnowledgeBase({
        tenant_id: tenantId,
        name: projectName.trim(),
        description: projectDescription.trim() || null,
        is_active: projectActive,
      });

      // Reload selected tenant details to get the latest projects.
      await refreshSelectedTenantDetails(tenantId);

      setShowAddProject(false);
      setProjectName("");
      setProjectDescription("");
      setProjectActive(true);

      setToast({
        message: "Project created successfully.",
        type: "success",
      });
    } catch (cause) {
      setProjectError(
        cause instanceof Error
          ? cause.message
          : "Unable to create project."
      );
    } finally {
      setCreatingProject(false);
    }
  }

  const selectedKnowledgeId = searchParams.get("knowledge");

  const selectedProject = selectedTenantDetails?.projects?.find(
    (project) => String(project.id) === selectedKnowledgeId
  );

  function handleOpenProject(projectId: string) {
    const params = new URLSearchParams(searchParams.toString());

    params.set("tenant", activeTenant?.tenant_id ?? "");
    params.set("knowledge", projectId);
    setActiveProjectTab("overview");

    router.push(`/dashboard?${params.toString()}`, {
      scroll: false,
    });
  }

  function handleCloseProjectPanel() {
    const params = new URLSearchParams(searchParams.toString());

    params.delete("knowledge");

    router.push(`/dashboard?${params.toString()}`, {
      scroll: false,
    });
  }

  useEffect(() => {
    const tenantId = activeTenant?.tenant_id;
    const knowledgeBaseId = selectedProject?.id;

    if (
      activeProjectTab !== "documents" ||
      !tenantId ||
      !knowledgeBaseId
    ) {
      return;
    }

    let cancelled = false;

    async function fetchDocuments() {
      try {
        setLoadingDocuments(true);
        setDocumentsError(null);

        const result = await knowledgeApi.getDocuments(
          tenantId!,
          String(knowledgeBaseId)
        );

        if (!cancelled) {
          setDocuments(result);
        }
      } catch (cause) {
        if (!cancelled) {
          setDocumentsError(
            cause instanceof Error
              ? cause.message
              : "Unable to load documents."
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingDocuments(false);
        }
      }
    }

    setDocuments([]);
    void fetchDocuments();

    return () => {
      cancelled = true;
    };
  }, [
    activeProjectTab,
    activeTenant?.tenant_id,
    selectedProject?.id,
  ]);

  async function loadDocuments(
    tenantId: string,
    knowledgeBaseId: string
  ) {
    try {
      setLoadingDocuments(true);
      setDocumentsError(null);

      const result = await knowledgeApi.getDocuments(
        tenantId,
        knowledgeBaseId
      );

      setDocuments(result);
    } catch (cause) {
      setDocumentsError(
        cause instanceof Error
          ? cause.message
          : "Unable to load documents."
      );
    } finally {
      setLoadingDocuments(false);
    }
  }

  async function handleReloadDocuments() {
    const tenantId = activeTenant?.tenant_id;
    const knowledgeBaseId = selectedProject?.id;

    if (!tenantId || !knowledgeBaseId) return;

    await loadDocuments(tenantId, String(knowledgeBaseId));
  }

  async function handleProcessDocument(documentId: string) {
    const tenantId = activeTenant?.tenant_id;
    const knowledgeBaseId = selectedProject?.id;

    if (!tenantId || !knowledgeBaseId) return;

    try {
      setProcessingDocumentId(documentId);
      setDocumentsError(null);

      await knowledgeApi.processDocument(
        tenantId,
        String(knowledgeBaseId),
        documentId
      );

      // Fetch the latest document status from the backend.
      await loadDocuments(tenantId, String(knowledgeBaseId));

      setToast({
        message: "Document processing requested successfully.",
        type: "success",
      });
    } catch (cause) {
      setToast({
        message: cause instanceof Error
          ? cause.message
          : "Unable to process document.", type: "error"
      });
    } finally {
      setProcessingDocumentId(null);
    }
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    setUploadError(null);
    setUploadFile(null);

    if (!file) return;

    const fileExtension = `.${file.name.split(".").pop()?.toLowerCase()}`;

    if (!ALLOWED_FILE_EXTENSIONS.includes(fileExtension)) {
      setUploadError("Only TXT, PDF, and DOCX files are allowed.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setUploadError("File size must not exceed 15 MB.");
      event.target.value = "";
      return;
    }

    setUploadFile(file);
  };

  const handleUploadDocument = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    const tenantId = activeTenant?.tenant_id;
    const knowledgeBaseId = selectedProject?.id;

    if (!tenantId || !knowledgeBaseId) {
      setUploadError("Unable to identify the selected project.");
      return;
    }

    if (!uploadFile) {
      setUploadError("Please select a document to upload.");
      return;
    }

    try {
      setUploadingDocument(true);
      setUploadError(null);

      await knowledgeApi.uploadDocument(
        tenantId,
        String(knowledgeBaseId),
        uploadFile,
        uploadScenario
      );

      setShowUploadModal(false);
      setUploadFile(null);
      setUploadScenario("");

      await loadDocuments(tenantId, String(knowledgeBaseId));

    } catch (error) {
      setUploadError(
        error instanceof Error
          ? error.message
          : "Unable to upload document."
      );
    } finally {
      setUploadingDocument(false);
    }
  };

  useEffect(() => {
    const tenantId = activeTenant?.tenant_id;
    const knowledgeBaseId = selectedProject?.id;

    if (
      activeProjectTab !== "ai-tokens" ||
      !tenantId ||
      !knowledgeBaseId
    ) {
      return;
    }

    let cancelled = false;

    const fetchAgentTokens = async () => {
      try {
        setLoadingAgentTokens(true);
        setAgentTokenError(null);

        const result = await agentApi.getAgentTokens(
          tenantId,
          String(knowledgeBaseId)
        );

        if (!cancelled) {
          setAgentTokens(result);
        }
      } catch (error) {
        if (!cancelled) {
          setAgentTokenError(
            error instanceof Error
              ? error.message
              : "Unable to load agent tokens."
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingAgentTokens(false);
        }
      }
    };

    setAgentTokens([]);
    void fetchAgentTokens();

    return () => {
      cancelled = true;
    };
  }, [
    activeProjectTab,
    activeTenant?.tenant_id,
    selectedProject?.id,
  ]);

  const handleCreateAgentToken = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    const tenantId = activeTenant?.tenant_id;
    const knowledgeBaseId = selectedProject?.id;

    if (!tenantId || !knowledgeBaseId) {
      setAgentTokenError("Unable to identify the selected project.");
      return;
    }

    if (!newTokenName.trim()) {
      setAgentTokenError("Please enter a token name.");
      return;
    }

    try {
      setCreatingAgentToken(true);
      setAgentTokenError(null);

      const result = await agentApi.createAgentToken(
        {name: newTokenName.trim()},
        tenantId,
        String(knowledgeBaseId),
      );

      setCreatedToken(result);

      // Add the newly created token to the visible list.
      setAgentTokens((previous) => [result, ...previous]);

      setNewTokenName("");
    } catch (error) {
      setAgentTokenError(
        error instanceof Error
          ? error.message
          : "Unable to create agent token."
      );
    } finally {
      setCreatingAgentToken(false);
    }
  };
  const handleDeleteAgentToken = async (tokenId: string) => {
    const tenantId = activeTenant?.tenant_id;
    const knowledgeBaseId = selectedProject?.id;

    if (!tenantId || !knowledgeBaseId) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this API token? Applications using this token will no longer be able to authenticate."
    );

    if (!confirmed) return;

    try {
      setDeletingTokenId(tokenId);
      setAgentTokenError(null);

      await agentApi.deleteAgentTokens(
        tenantId,
        String(knowledgeBaseId),
        tokenId
      );

      setAgentTokens((previous) =>
        previous.filter((token) => token.id !== tokenId)
      );
    } catch (error) {
      setAgentTokenError(
        error instanceof Error
          ? error.message
          : "Unable to delete agent token."
      );
    } finally {
      setDeletingTokenId(null);
    }
  };
  const handleCopyText = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setToast({
        message: "Copied to clipboard!",
        type: "success",
      });
    } catch {
      setAgentTokenError("Unable to copy to clipboard.");
    }
  };


  return (
    <main className="page-shell">
      {toast && (
        <div className={`toast-message ${toast.type}`}>
          <span className="toast-icon">
            {toast.type === "success" ? "✓" : "!"}
          </span>

          <span>{toast.message}</span>

          <button onClick={() => setToast(null)}>
            ×
          </button>
        </div>
      )}
      <header className="topbar">
        <div className="brand-inline"><span className="brand-mark small">M</span><span>AI Agent Platform</span></div>
        <div className="topbar-actions"><span className="user-email">{user?.email}</span><button className="text-button" onClick={logout}>Sign out</button></div>
      </header>

      <section className="content-wrap">
        <p className="eyebrow">TENANT WORKSPACE</p>
        <h1>You're signed in</h1>
        <p className="muted">Your authenticated session is connected to the selected tenant.</p>

        <div className="dashboard-grid">
          <article className="info-card">
            <span className="card-label">ACTIVE TENANT</span>
            <h2>{activeTenant?.name}</h2>
            <span className="role-pill">{activeTenant?.role ? TENANT_ROLE_LABELS[activeTenant.role] : ""}</span>
            <p className="muted">Tenant context is active for this session.</p>
            <button className="secondary-button" onClick={handleSwitchTenant}>Switch tenant</button>
          </article>
          <article className="info-card">
            <span className="card-label">AUTHENTICATED USER</span>
            <h2>{user?.username || "Account"}</h2>
            <p className="muted">{user?.email}</p>
            <button className="secondary-button" onClick={handleRefresh}>Refresh /me</button>
          </article>
        </div>


        <section className="tenant-users-card">

          <div className="tenant-users-header">
            <div>
              <h2>Tenant Users</h2>
              <p>Manage users and their permissions in this tenant.</p>
            </div>

            {isAdmin && (
              <button
                className="add-user-button"
                onClick={() => {
                  setUserEmail("");
                  setUserRole("ai_user");
                  setSelectedUser(null);
                  setShowAddUser(true);
                }}
              >
                + Add User
              </button>
            )}
          </div>

          {loadingUsers && <p className="muted">Loading users...</p>}

          {userError && (
            <p className="error-message">{userError}</p>
          )}

          {!loadingUsers && !userError && (
            <div className="tenant-table-wrapper">
              <table className="tenant-users-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Username</th>
                    <th>Roles</th>
                    {isAdmin && <th></th>}
                  </tr>
                </thead>

                <tbody>
                  {users.map((tenantUser) => (
                    <tr key={tenantUser.user_id}>
                      <td className="user-name-cell">
                        {tenantUser.user_name}
                      </td>

                      <td>{tenantUser.user_email}</td>

                      <td>
                        <span className="tenant-role-badge">
                          {TENANT_ROLE_LABELS[tenantUser.tenant_role]}
                        </span>
                      </td>

                      {isAdmin && (
                        <td className="user-actions-cell">
                          <button
                            className="user-menu-button"
                            onClick={(event) => {
                              if (openMenuUserId === tenantUser.user_id) {
                                setOpenMenuUserId(null);
                                setMenuPosition(null);
                                return;
                              }

                              const rect = event.currentTarget.getBoundingClientRect();

                              const menuWidth = 200;
                              const menuHeight = 100;

                              // Prefer opening above the button.
                              let top = rect.top - menuHeight - 8;

                              // If there isn't enough room above, open below.
                              if (top < 8) {
                                top = rect.bottom + 8;
                              }

                              const left = Math.max(
                                8,
                                Math.min(
                                  rect.right - menuWidth,
                                  window.innerWidth - menuWidth - 8
                                )
                              );

                              setMenuPosition({ top, left });
                              setOpenMenuUserId(tenantUser.user_id);
                            }}
                          >
                            <MoreVertical size={20} />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}

                  {users.length === 0 && (
                    <tr>
                      <td colSpan={isAdmin ? 4 : 3} className="empty-users">
                        No users found in this tenant.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="projects-card">
          <div className="projects-header">
            <div>
              <h2>Projects</h2>
              <p>Projects available in this tenant workspace.</p>
            </div>

            <div className="projects-header-actions">
              <span className="project-count">
                {selectedTenantDetails?.projects?.length ?? 0} Projects
              </span>

              {canAddProject && (
                <button
                  className="add-project-button"
                  onClick={() => {
                    setProjectName("");
                    setProjectDescription("");
                    setProjectActive(true);
                    setProjectError(null);
                    setShowAddProject(true);
                  }}
                >
                  + Add Project
                </button>
              )}
            </div>
          </div>

          <div className="projects-list">
            {!selectedTenantDetails?.projects?.length ? (
              <p className="muted">No projects available.</p>
            ) : (
              selectedTenantDetails.projects.map((project) => (
                <div
                  key={project.id}
                  className="project-item clickable-project"
                  role="button"
                  tabIndex={0}
                  onClick={() => handleOpenProject(String(project.id))}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      handleOpenProject(String(project.id));
                    }
                  }}
                >
                  <div className="project-info">
                    <h3>{project.name}</h3>
                    <p>{project.description || "No description available."}</p>
                  </div>

                  <div className="project-status">
                    <span
                      className={`status-dot ${project.is_active ? "active" : "inactive"
                        }`}
                    />
                    <span className={project.is_active ? "active-text" : "inactive-text"}>
                      {project.is_active ? "Active" : "Inactive"}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

      </section>

      {openMenuUserId && menuPosition &&
        createPortal(
          <div
            className="floating-user-menu"
            style={{
              position: "fixed",
              top: menuPosition.top,
              left: menuPosition.left,
            }}
          >
            <button
              onClick={() => {
                const selected = users.find(
                  (u) => u.user_id === openMenuUserId
                );

                if (selected) {
                  setSelectedUser(selected);
                  setUserEmail(selected.user_email);
                  setUserRole(selected.tenant_role);
                  setShowRoleModal(true);
                }

                setOpenMenuUserId(null);
                setMenuPosition(null);
              }}
            >
              <Pencil size={15} />
              Edit Role
            </button>

            <button
              className="delete-user-action"
              onClick={() => {
                const selected = users.find(
                  (u) => u.user_id === openMenuUserId
                );

                if (selected) {
                  setSelectedUser(selected);
                  setShowDeleteModal(true);
                }

                setOpenMenuUserId(null);
                setMenuPosition(null);
              }}
            >
              <Trash2 size={15} />
              Delete User
            </button>
          </div>,
          document.body
        )}

      {(showAddUser || showRoleModal) &&
        createPortal(
          <div
            className="user-modal-overlay"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setShowAddUser(false);
                setShowRoleModal(false);
              }
            }}
          >
            <div className="user-modal">
              <div className="user-modal-header">
                <div>
                  <h2>
                    {showAddUser ? "Add User" : "Edit User"}
                  </h2>
                  <p>
                    {showAddUser
                      ? "Add a user to this tenant workspace."
                      : "Update this user's tenant access."}
                  </p>
                </div>

                <button
                  className="modal-close-button"
                  onClick={() => {
                    setShowAddUser(false);
                    setShowRoleModal(false);
                  }}
                >
                  ×
                </button>
              </div>

              <div className="user-modal-body">
                <label htmlFor="user-email">Email Address</label>

                <input
                  id="user-email"
                  type="email"
                  value={userEmail}
                  onChange={(event) => setUserEmail(event.target.value)}
                  placeholder="Enter user email"
                  disabled={showRoleModal}
                />

                <label htmlFor="user-role">Tenant Role</label>

                <select
                  id="user-role"
                  value={userRole}
                  onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                    setUserRole(event.target.value as TenantRole)
                  }
                >
                  <option value="admin">Admin</option>
                  <option value="folder_administrator">
                    Folder Administrator
                  </option>
                  <option value="ai_user">AI User</option>
                </select>
                {inviteError && (
                  <p className="error-message">{inviteError}</p>
                )}
              </div>

              <div className="user-modal-footer">
                <button
                  className="modal-cancel-button"
                  onClick={() => {
                    setShowAddUser(false);
                    setShowRoleModal(false);
                  }}
                >
                  Cancel
                </button>

                <button
                  className="modal-submit-button"
                  onClick={handleSaveUser}
                  disabled={invitingUser}
                >
                  {invitingUser
                    ? "Saving..."
                    : showAddUser
                      ? "Send Invitation"
                      : "Save Changes"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {showDeleteModal && selectedUser &&
        createPortal(
          <div
            className="user-modal-overlay"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setShowDeleteModal(false);
                setSelectedUser(null);
              }
            }}
          >
            <div className="user-modal delete-confirm-modal">
              <div className="user-modal-header">
                <div>
                  <h2>Delete User</h2>
                  <p>
                    Are you sure you want to remove this user from the tenant?
                  </p>
                </div>

                <button
                  className="modal-close-button"
                  onClick={() => {
                    setShowDeleteModal(false);
                    setSelectedUser(null);
                  }}
                >
                  ×
                </button>
              </div>

              <div className="user-modal-body">
                <p>
                  <strong>{selectedUser.user_name}</strong>
                </p>
                <p>{selectedUser.user_email}</p>

                <p className="error-message">
                  This action cannot be undone.
                </p>
              </div>

              <div className="user-modal-footer">
                <button
                  className="modal-cancel-button"
                  onClick={() => {
                    setShowDeleteModal(false);
                    setSelectedUser(null);
                  }}
                >
                  Cancel
                </button>

                <button
                  className="delete-confirm-button"
                  onClick={handleDeleteUser}
                  disabled={deletingUser}
                >
                  {deletingUser ? (
                    <>
                      <span className="button-spinner"></span>
                      Deleting...
                    </>
                  ) : (
                    "Delete User"
                  )}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {showAddProject &&
        createPortal(
          <div
            className="user-modal-overlay"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !creatingProject) {
                setShowAddProject(false);
              }
            }}
          >
            <div className="user-modal">
              <div className="user-modal-header">
                <div>
                  <h2>Add Project</h2>
                  <p>Create a new project in this tenant workspace.</p>
                </div>

                <button
                  className="modal-close-button"
                  disabled={creatingProject}
                  onClick={() => setShowAddProject(false)}
                >
                  ×
                </button>
              </div>

              <div className="user-modal-body">
                <label htmlFor="project-name">Project Name</label>

                <input
                  id="project-name"
                  type="text"
                  value={projectName}
                  onChange={(event) => setProjectName(event.target.value)}
                  placeholder="Enter project name"
                  disabled={creatingProject}
                />

                <label htmlFor="project-description">Description</label>

                <textarea
                  id="project-description"
                  value={projectDescription}
                  onChange={(event) =>
                    setProjectDescription(event.target.value)
                  }
                  placeholder="Enter project description (optional)"
                  rows={3}
                  disabled={creatingProject}
                />

                <label className="project-active-label">
                  <input
                    type="checkbox"
                    checked={projectActive}
                    onChange={(event) =>
                      setProjectActive(event.target.checked)
                    }
                    disabled={creatingProject}
                  />
                  Active Project
                </label>

                {projectError && (
                  <p className="error-message">{projectError}</p>
                )}
              </div>

              <div className="user-modal-footer">
                <button
                  className="modal-cancel-button"
                  disabled={creatingProject}
                  onClick={() => setShowAddProject(false)}
                >
                  Cancel
                </button>

                <button
                  className="modal-submit-button"
                  onClick={handleCreateProject}
                  disabled={creatingProject}
                >
                  {creatingProject ? (
                    <>
                      <span className="button-spinner" />
                      Creating...
                    </>
                  ) : (
                    "Create Project"
                  )}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {selectedProject && (
        <div className="project-panel-overlay">
          <aside className="project-details-panel">

            {/* Fixed project header */}
            <div className="project-panel-header">
              <div>
                <span className="panel-eyebrow">PROJECT DETAILS</span>
                <h2>{selectedProject.name}</h2>
              </div>

              <button
                className="project-panel-close"
                onClick={handleCloseProjectPanel}
                aria-label="Close project details"
              >
                ×
              </button>
            </div>

            {/* Fixed tabs */}
            <div className="project-tabs">
              <button
                className={activeProjectTab === "overview" ? "active" : ""}
                onClick={() => setActiveProjectTab("overview")}
              >
                Overview
              </button>

              <button
                className={activeProjectTab === "documents" ? "active" : ""}
                onClick={() => setActiveProjectTab("documents")}
              >
                Documents
              </button>

              <button
                className={activeProjectTab === "ai-tokens" ? "active" : ""}
                onClick={() => setActiveProjectTab("ai-tokens")}
              >
                AI Tokens
              </button>
            </div>

            {/* Scrollable tab content */}
            <div className="project-panel-content">

              {activeProjectTab === "overview" && (
                <div className="project-tab-content">
                  <section className="project-detail-section">
                    <h3>Project Overview</h3>

                    <p>
                      {selectedProject.description ||
                        "No description available."}
                    </p>
                  </section>

                  <section className="project-detail-section">
                    <h3>Project Information</h3>

                    <div className="project-detail-row">
                      <span>Project Name</span>
                      <strong>{selectedProject.name}</strong>
                    </div>

                    <div className="project-detail-row">
                      <span>Project ID</span>
                      <strong>{selectedProject.id}</strong>
                    </div>

                    <div className="project-detail-row">
                      <span>Status</span>

                      <span
                        className={`project-detail-status ${selectedProject.is_active
                          ? "active-text"
                          : "inactive-text"
                          }`}
                      >
                        <span
                          className={`status-dot ${selectedProject.is_active
                            ? "active"
                            : "inactive"
                            }`}
                        />
                        {selectedProject.is_active ? "Active" : "Inactive"}
                      </span>
                    </div>
                  </section>
                </div>
              )}

              {activeProjectTab === "documents" && (
                <div className="project-tab-content">

                  <div className="documents-header">
                    <div>
                      <h3>Project Documents</h3>
                      <p>
                        Manage and process documents in this knowledge base.
                      </p>
                    </div>

                    <div className="documents-header-actions">

                      {canAddProject && <button
                        className="upload-document-button"
                        onClick={() => {
                          setUploadError(null);
                          setShowUploadModal(true);
                        }}
                      >
                        <span>+</span>
                        Upload Document
                      </button>}

                      <button
                        className="reload-documents-button"
                        onClick={handleReloadDocuments}
                        disabled={loadingDocuments}
                        title="Reload documents"
                      >
                        <RefreshCw
                          size={16}
                          className={loadingDocuments ? "refresh-spinning" : ""}
                        />
                        <span>Reload</span>
                      </button>
                    </div>
                  </div>

                  {loadingDocuments && documents.length === 0 && (
                    <div className="documents-loading">
                      <RefreshCw size={20} className="refresh-spinning" />
                      <span>Loading documents...</span>
                    </div>
                  )}

                  {!loadingDocuments && !documentsError && documents.length === 0 && (
                    <div className="project-empty-state">
                      <FileText size={32} />
                      <h4>No documents yet</h4>
                      <p>
                        Upload documents to build this project's knowledge base.
                      </p>
                    </div>
                  )}

                  {documents.length > 0 && (
                    <div className="documents-list">

                      {documents.map((document) => {
                        const isProcessed =
                          document.status.toLowerCase() === "completed";

                        const isProcessing =
                          processingDocumentId === document.id;

                        return (
                          <div
                            key={document.id}
                            className="document-item"
                          >
                            <div className="document-main">
                              <div className="document-icon">
                                <FileText size={21} />
                              </div>

                              <div className="document-info">
                                <h4>{document.filename}</h4>

                                <p>
                                  {document.file_type}
                                  {document.scenario
                                    ? ` • ${document.scenario}`
                                    : ""}
                                </p>

                                <span className="document-date">
                                  Uploaded:{" "}
                                  {new Date(document.created_at).toLocaleDateString()}
                                </span>
                              </div>
                            </div>

                            <div className="document-actions">

                              <span
                                className={`document-status ${isProcessed ? "processed" : "not-processed"
                                  }`}
                              >
                                <span className="status-dot" />
                                {DOCUMENT_STATUS_LABELS[document.status]}
                              </span>

                              {canAddProject && <button
                                className={`activate-document-button ${isProcessed ? "processed-button" : ""
                                  }`}
                                disabled={isProcessed || isProcessing}
                                onClick={() =>
                                  handleProcessDocument(document.id)
                                }
                                title={
                                  isProcessed
                                    ? "Document already processed"
                                    : "Process document"
                                }
                              >
                                {isProcessing ? (
                                  <>
                                    <RefreshCw
                                      size={14}
                                      className="refresh-spinning"
                                    />
                                    Processing...
                                  </>
                                ) : isProcessed ? (
                                  "Processed"
                                ) : (
                                  <>
                                    <Play size={14} />
                                    Activate
                                  </>
                                )}
                              </button>}

                            </div>
                          </div>
                        );
                      })}

                    </div>
                  )}

                </div>
              )}

              {activeProjectTab === "ai-tokens" && (
                <div className="project-tab-content">

                  {/* Header */}
                  <div className="documents-header">
                    <div>
                      <h3>AI Agent Tokens</h3>
                      <p>
                        Create and manage API tokens for accessing this project's AI agent.
                      </p>
                    </div>

                    {selectedProject.is_active && <button
                      className="create-token-button"
                      onClick={() => {
                        setNewTokenName("");
                        setAgentTokenError(null);
                        setCreatedToken(null);
                        setShowCreateTokenModal(true);
                      }}
                    >
                      <Plus size={16} />
                      Create Token
                    </button>}
                  </div>

                  {agentTokenError && (
                    <p className="error-message">{agentTokenError}</p>
                  )}

                  {loadingAgentTokens && (
                    <div className="documents-loading">
                      <RefreshCw size={20} className="refresh-spinning" />
                      <span>Loading agent tokens...</span>
                    </div>
                  )}

                  {!loadingAgentTokens && !agentTokenError && (
                    <>
                      {/* My Tokens */}
                      <div className="token-section">

                        <div className="token-section-header">
                          <div>
                            <h3>My Tokens</h3>
                            <p>API tokens created by you.</p>
                          </div>

                          <span className="token-count">
                            {agentTokens.filter(
                              (token) => token.user_id === user?.id
                            ).length}
                          </span>
                        </div>

                        <div className="agent-token-list">
                          {agentTokens
                            .filter((token) => token.user_id === user?.id)
                            .map((token) => (
                              <div className="agent-token-item" key={token.id}>

                                <div className="agent-token-icon">
                                  <KeyRound size={21} />
                                </div>

                                <div className="agent-token-info">
                                  <h4>{token.name}</h4>

                                  <p>
                                    {token.token_prefix}••••••••
                                  </p>

                                  <span>
                                    Created:{" "}
                                    {new Date(token.created_at).toLocaleDateString()}
                                  </span>
                                </div>

                                <div className="agent-token-actions">
                                  <button
                                    className="delete-token-button"
                                    onClick={() => handleDeleteAgentToken(token.id)}
                                    disabled={deletingTokenId === token.id}
                                    title="Delete token"
                                  >
                                    {deletingTokenId === token.id ? (
                                      <RefreshCw
                                        size={16}
                                        className="refresh-spinning"
                                      />
                                    ) : (
                                      <Trash2 size={16} />
                                    )}
                                  </button>
                                </div>

                              </div>
                            ))}

                          {agentTokens.filter(
                            (token) => token.user_id === user?.id
                          ).length === 0 && (
                              <div className="token-empty-state">
                                <KeyRound size={28} />
                                <h4>No tokens created yet</h4>
                                <p>Create your first API token to access this agent.</p>
                              </div>
                            )}
                        </div>

                      </div>

                      {/* Members' Tokens - Admin only */}
                      {isAdmin && (
                        <div className="token-section members-token-section">

                          <div className="token-section-header">
                            <div>
                              <h3>Members' Tokens</h3>
                              <p>API tokens created by other tenant members.</p>
                            </div>

                            <span className="token-count">
                              {agentTokens.filter(
                                (token) => token.user_id !== user?.id
                              ).length}
                            </span>
                          </div>

                          <div className="agent-token-list">

                            {agentTokens
                              .filter((token) => token.user_id !== user?.id)
                              .map((token) => (
                                <div className="agent-token-item" key={token.id}>

                                  <div className="agent-token-icon">
                                    <KeyRound size={21} />
                                  </div>

                                  <div className="agent-token-info">
                                    <h4>{token.name}</h4>

                                    <p>
                                      {token.token_prefix}••••••••
                                    </p>

                                    <span>
                                      Owner: {token.user_name} ({token.user_email})
                                    </span>

                                    <span>
                                      Created:{" "}
                                      {new Date(token.created_at).toLocaleDateString()}
                                    </span>
                                  </div>

                                  <div className="agent-token-actions">
                                    <button
                                      className="delete-token-button"
                                      onClick={() => handleDeleteAgentToken(token.id)}
                                      disabled={deletingTokenId === token.id}
                                      title="Delete token"
                                    >
                                      {deletingTokenId === token.id ? (
                                        <RefreshCw
                                          size={16}
                                          className="refresh-spinning"
                                        />
                                      ) : (
                                        <Trash2 size={16} />
                                      )}
                                    </button>
                                  </div>

                                </div>
                              ))}

                            {agentTokens.filter(
                              (token) => token.user_id !== user?.id
                            ).length === 0 && (
                                <div className="token-empty-state">
                                  <KeyRound size={28} />
                                  <h4>No member tokens</h4>
                                  <p>Other members haven't created any tokens yet.</p>
                                </div>
                              )}

                          </div>
                        </div>
                      )}
                    </>
                  )}

                  {/* Create Token Modal */}
                  {showCreateTokenModal && (
                    <div className="upload-modal-overlay">

                      <div className="upload-modal agent-token-modal">

                        <div className="upload-modal-header">
                          <div>
                            <h3>
                              {createdToken ? "Token Created Successfully" : "Create Agent Token"}
                            </h3>

                            <p>
                              {createdToken
                                ? "Copy your token now. The full token will not be shown again."
                                : "Generate an API token for this knowledge base."}
                            </p>
                          </div>

                          <button
                            type="button"
                            className="upload-modal-close"
                            onClick={() => {
                              setShowCreateTokenModal(false);
                              setCreatedToken(null);
                              setNewTokenName("");
                            }}
                          >
                            <X size={20} />
                          </button>
                        </div>

                        {!createdToken ? (
                          <form onSubmit={handleCreateAgentToken}>

                            <div className="upload-form-group">
                              <label htmlFor="agent-token-name">
                                Token Name <span>*</span>
                              </label>

                              <input
                                id="agent-token-name"
                                type="text"
                                placeholder="e.g. Invoice Automation"
                                value={newTokenName}
                                onChange={(event) =>
                                  setNewTokenName(event.target.value)
                                }
                                disabled={creatingAgentToken}
                                required
                                autoFocus
                              />

                              <small>
                                Give this token a meaningful name so you can identify its purpose.
                              </small>
                            </div>

                            {agentTokenError && (
                              <p className="error-message">{agentTokenError}</p>
                            )}

                            <div className="upload-modal-actions">

                              <button
                                type="button"
                                className="upload-cancel-button"
                                onClick={() => setShowCreateTokenModal(false)}
                                disabled={creatingAgentToken}
                              >
                                Cancel
                              </button>

                              <button
                                type="submit"
                                className="upload-submit-button"
                                disabled={!newTokenName.trim() || creatingAgentToken}
                              >
                                {creatingAgentToken ? (
                                  <>
                                    <RefreshCw
                                      size={15}
                                      className="refresh-spinning"
                                    />
                                    Creating...
                                  </>
                                ) : (
                                  <>
                                    <Plus size={15} />
                                    Create Token
                                  </>
                                )}
                              </button>

                            </div>
                          </form>
                        ) : (
                          <div className="created-token-content">

                            <div className="token-success-message">
                              <KeyRound size={22} />
                              <span>Your API token is ready.</span>
                            </div>

                            <div className="upload-form-group">
                              <label>Token Name</label>
                              <div className="token-copy-field">
                                <span>{createdToken.name}</span>
                              </div>
                            </div>

                            <div className="upload-form-group">
                              <label>API Token</label>

                              <div className="token-copy-field">
                                <span>{createdToken.token}</span>

                                <button
                                  type="button"
                                  onClick={() => handleCopyText(createdToken.token)}
                                  title="Copy API token"
                                >
                                  <Copy size={16} />
                                </button>
                              </div>
                            </div>

                            <div className="upload-form-group">
                              <label>Agent API URL</label>

                              <div className="token-copy-field">
                                <span>{createdToken.url}</span>

                                <button
                                  type="button"
                                  onClick={() => handleCopyText(createdToken.url)}
                                  title="Copy API URL"
                                >
                                  <Copy size={16} />
                                </button>
                              </div>
                            </div>

                            <p className="token-security-warning">
                              Keep this token secret. Anyone with this token may be able to
                              access the API according to its permissions.
                            </p>

                            <div className="upload-modal-actions">
                              <button
                                type="button"
                                className="upload-submit-button"
                                onClick={() => {
                                  setShowCreateTokenModal(false);
                                  setCreatedToken(null);
                                }}
                              >
                                Done
                              </button>
                            </div>

                          </div>
                        )}

                      </div>
                    </div>
                  )}

                </div>
              )}

            </div>
          </aside>
        </div>
      )}

      {showUploadModal && (
        <div className="upload-modal-overlay">
          <div className="upload-modal">

            <div className="upload-modal-header">
              <div>
                <h3>Upload Document</h3>
                <p>Add a document to this knowledge base.</p>
              </div>

              <button
                type="button"
                className="upload-modal-close"
                onClick={() => {
                  if (!uploadingDocument) {
                    setShowUploadModal(false);
                    setUploadFile(null);
                    setUploadScenario("");
                    setUploadError(null);
                  }
                }}
                disabled={uploadingDocument}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleUploadDocument}>
              <div className="upload-form-group">
                <label htmlFor="document-file">
                  Select Document <span>*</span>
                </label>

                <input
                  id="document-file"
                  type="file"
                  accept=".txt,.pdf,.docx"
                  onChange={handleFileChange}
                  disabled={uploadingDocument}
                />

                <small>
                  Supported formats: TXT, PDF, DOCX. Maximum file size: 15 MB.
                </small>

                {uploadFile && (
                  <div className="selected-file-info">
                    <FileText size={16} />
                    <span>{uploadFile.name}</span>
                    <span>
                      {(uploadFile.size / (1024 * 1024)).toFixed(2)} MB
                    </span>
                  </div>
                )}
              </div>

              <div className="upload-form-group">
                <label htmlFor="document-scenario">
                  Scenario
                </label>

                <input
                  id="document-scenario"
                  type="text"
                  placeholder="Enter scenario name (optional)"
                  value={uploadScenario}
                  onChange={(event) => setUploadScenario(event.target.value)}
                  disabled={uploadingDocument}
                />
              </div>

              {uploadError && (
                <p className="error-message">{uploadError}</p>
              )}

              <div className="upload-modal-actions">
                <button
                  type="button"
                  className="upload-cancel-button"
                  onClick={() => {
                    setShowUploadModal(false);
                    setUploadFile(null);
                    setUploadScenario("");
                    setUploadError(null);
                  }}
                  disabled={uploadingDocument}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="upload-submit-button"
                  disabled={!uploadFile || uploadingDocument}
                >
                  {uploadingDocument ? (
                    <>
                      <RefreshCw size={15} className="refresh-spinning" />
                      Uploading...
                    </>
                  ) : (
                    "Upload Document"
                  )}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}
    </main>
  );
}

