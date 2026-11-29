import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { KeyRound, Power, Save, Trash2 } from "lucide-react";
import {
  useChangeUserPasswordMutation,
  useDeleteUserMutation,
  useUpdateUserMutation,
} from "@/api/user.api";
import { ErrorAlert } from "@/components/custom/ErrorAlert";
import { useAuthStore } from "@/store/auth.store";
import type { UpdateUserDTO, UserResponseDTO } from "@/types/user.type";
import { Field, Panel, StatusPill, SuccessNote } from "./AdminPanel";
import { buttonClass, fieldClass } from "./styles";

const ROLES = ["ADMIN", "SUPERVISOR", "AGENT", "STAFF", "CUSTOMER"];
const LEVELS = ["L1", "L2", "L3"];

/** Admin-only account management: details, status, password and deletion. */
export function UserAccountManager({ user }: { user: UserResponseDTO }) {
  const navigate = useNavigate();
  const currentUserId = useAuthStore((s) => s.user?.id);
  const isSelf = currentUserId === user.id;

  const updateMutation = useUpdateUserMutation();
  const statusMutation = useUpdateUserMutation();
  const passwordMutation = useChangeUserPasswordMutation();
  const deleteMutation = useDeleteUserMutation();

  // ---- account details ----
  const [username, setUsername] = useState(user.username);
  const [role, setRole] = useState(user.role.toUpperCase());
  const [level, setLevel] = useState(user.level ?? "L1");
  const [detailsSaved, setDetailsSaved] = useState(false);

  const isAgent = role === "AGENT";
  const effectiveLevel = isAgent ? level : null;
  const detailsChanged =
    username.trim() !== user.username ||
    role !== user.role.toUpperCase() ||
    effectiveLevel !== (user.level ?? null);

  const saveDetails = (e: React.FormEvent) => {
    e.preventDefault();
    setDetailsSaved(false);
    const payload: UpdateUserDTO = {};
    if (username.trim() !== user.username) payload.username = username.trim();
    if (role !== user.role.toUpperCase()) payload.role = role;
    if (effectiveLevel !== (user.level ?? null) || payload.role) payload.level = effectiveLevel;
    updateMutation.mutate({ id: user.id, payload }, { onSuccess: () => setDetailsSaved(true) });
  };

  // ---- status ----
  const toggleStatus = () => {
    const activate = !user.is_active;
    if (
      !activate &&
      !window.confirm(
        `Deactivate ${user.username}? They will be signed out immediately and will not be able to log in until reactivated.`
      )
    ) {
      return;
    }
    statusMutation.mutate({ id: user.id, payload: { is_active: activate } });
  };

  // ---- password ----
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSaved, setPasswordSaved] = useState(false);

  const changePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordSaved(false);
    setPasswordError("");
    if (password.length < 8) return setPasswordError("Password must be at least 8 characters.");
    if (password !== confirmPassword) return setPasswordError("Passwords do not match.");
    passwordMutation.mutate(
      { id: user.id, password },
      {
        onSuccess: () => {
          setPassword("");
          setConfirmPassword("");
          setPasswordSaved(true);
        },
      }
    );
  };

  // ---- delete ----
  const deleteAccount = () => {
    if (
      !window.confirm(
        `Permanently delete the account "${user.username}" (${user.email})?\n\n` +
          "This removes the user and their team memberships and cannot be undone. " +
          "Tickets they raised or handled will keep their history.\n\n" +
          "To keep the record, deactivate the account instead."
      )
    ) {
      return;
    }
    deleteMutation.mutate(user.id, { onSuccess: () => navigate("/dashboard/users", { replace: true }) });
  };

  return (
    <div className="space-y-5">
      <Panel title="Account Details" description="Update the user's name, role and support level.">
        <form onSubmit={saveDetails} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Field label="Username">
              <input
                className={fieldClass}
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setDetailsSaved(false);
                }}
                required
              />
            </Field>
            <Field label="Role" hint={isSelf ? "You cannot change your own role." : undefined}>
              <select
                className={fieldClass}
                value={role}
                disabled={isSelf}
                onChange={(e) => {
                  setRole(e.target.value);
                  setDetailsSaved(false);
                }}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Level" hint={isAgent ? "Determines which tier of teams the agent can join." : "Only agents have a level."}>
              <select
                className={fieldClass}
                value={isAgent ? level : ""}
                disabled={!isAgent}
                onChange={(e) => {
                  setLevel(e.target.value);
                  setDetailsSaved(false);
                }}
              >
                {isAgent ? (
                  LEVELS.map((l) => (
                    <option key={l} value={l}>
                      Level {l.slice(1)} ({l})
                    </option>
                  ))
                ) : (
                  <option value="">N/A</option>
                )}
              </select>
            </Field>
          </div>

          <ErrorAlert error={updateMutation.error} fallback="Failed to update the account." />
          {detailsSaved && <SuccessNote>Account details updated.</SuccessNote>}

          <div className="flex justify-end">
            <button type="submit" className={buttonClass.primary} disabled={!detailsChanged || updateMutation.isPending}>
              <Save className="w-4 h-4" />
              {updateMutation.isPending ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      </Panel>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Panel title="Account Status" description="Inactive users cannot sign in.">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-slate-600">Current status</span>
              {!user.is_active && user.is_verified === false ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-amber-50 text-amber-700 border-amber-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  Pending email verification
                </span>
              ) : (
                <StatusPill active={user.is_active} />
              )}
            </div>
            <ErrorAlert error={statusMutation.error} fallback="Failed to change the account status." />
            {isSelf ? (
              <p className="text-xs text-slate-500">You cannot deactivate your own account.</p>
            ) : (
              <button
                type="button"
                onClick={toggleStatus}
                disabled={statusMutation.isPending}
                className={user.is_active ? buttonClass.dangerOutline : buttonClass.success}
              >
                <Power className="w-4 h-4" />
                {statusMutation.isPending ? "Updating..." : user.is_active ? "Deactivate account" : "Activate account"}
              </button>
            )}
          </div>
        </Panel>

        <Panel title="Change Password" description="Set a new password. The user is signed out of all sessions.">
          <form onSubmit={changePassword} className="space-y-3">
            <Field label="New password">
              <input
                type="password"
                autoComplete="new-password"
                className={fieldClass}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                minLength={8}
                required
              />
            </Field>
            <Field label="Confirm password">
              <input
                type="password"
                autoComplete="new-password"
                className={fieldClass}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </Field>
            {passwordError && <ErrorAlert error={new Error(passwordError)} />}
            <ErrorAlert error={passwordMutation.error} fallback="Failed to change the password." />
            {passwordSaved && <SuccessNote>Password changed. The user must sign in again with the new password.</SuccessNote>}
            <button type="submit" className={buttonClass.primary} disabled={passwordMutation.isPending}>
              <KeyRound className="w-4 h-4" />
              {passwordMutation.isPending ? "Updating..." : "Change password"}
            </button>
          </form>
        </Panel>
      </div>

      <Panel title="Delete Account" tone="danger" description="Permanently remove this user. This cannot be undone.">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-slate-600">
            {isSelf
              ? "You cannot delete your own account."
              : "Prefer deactivating the account if you may need it again."}
          </p>
          {!isSelf && (
            <button type="button" onClick={deleteAccount} disabled={deleteMutation.isPending} className={buttonClass.danger}>
              <Trash2 className="w-4 h-4" />
              {deleteMutation.isPending ? "Deleting..." : "Delete account"}
            </button>
          )}
        </div>
        <ErrorAlert error={deleteMutation.error} fallback="Failed to delete the account." className="mt-3" />
      </Panel>
    </div>
  );
}

export default UserAccountManager;
