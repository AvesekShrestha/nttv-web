import { useState, type SubmitEvent } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  UserCheck,
  Shield,
  Mail,
  Hash,
  Clock,
  AlertCircle,
  Award,
  Edit3,
  Save,
  X,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

import { useUserDetailQuery } from "@/api/user.api";
import { PageHeader } from "@/components/custom/PageHeader";
import { useAuthStore } from "@/store/auth.store";
import { api } from "@/lib/axios";
import { Button } from "@/components/ui/button";
import type { AuthUser } from "@/types/auth.type";

export function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const currentUser = useAuthStore((state) => state.user);
  const updateUser = useAuthStore((state) => state.updateUser);
  const isSelf = currentUser?.id === id;

  const [isEditing, setIsEditing] = useState(false);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const {
    data: user,
    isLoading,
    isError,
  } = useUserDetailQuery(id || "");

  const handleStartEditing = () => {
    if (user) {
      setUsername(user.username);
      setEmail(user.email);
    }

    setIsEditing(true);
  };

  const handleSave = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!id) return;

    setIsSaving(true);

    try {
      const { data: updatedUser } = await api.patch<
        Partial<Pick<AuthUser, "username" | "email">>
      >(`/api/v1/user/${id}`, {
        username,
        email,
      });

      if (isSelf) {
        updateUser({
          username: updatedUser?.username ?? username,
          email: updatedUser?.email ?? email,
        });
      }

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["users", "detail", id],
        }),
        queryClient.invalidateQueries({
          queryKey: ["users", "list"],
        }),
      ]);

      setIsEditing(false);
    } catch {
      // Error handling and notifications are managed by the API layer.
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8 flex items-center justify-center text-muted-foreground transition-colors">
        <div className="flex items-center gap-2 text-xs font-mono">
          <div className="w-3.5 h-3.5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          Loading profile...
        </div>
      </div>
    );
  }

  if (isError || !user) {
    return (
      <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8 flex flex-col items-center justify-center space-y-4 text-center transition-colors">
        <AlertCircle className="w-8 h-8 text-destructive" />

        <h2 className="text-lg font-semibold text-foreground">
          User Not Found
        </h2>

        <p className="text-xs text-muted-foreground">
          The requested profile could not be loaded.
        </p>

        <Button
          type="button"
          variant="secondary"
          onClick={() => navigate(-1)}
          className="font-medium text-xs h-8 px-3.5 rounded-lg border border-border transition-colors"
        >
          Go Back
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6 text-foreground transition-colors">
      <PageHeader
        title="User Profile"
        subtitle="Viewing account information"
        showBack
        actions={
          isSelf &&
          !isEditing && (
            <Button
              type="button"
              onClick={handleStartEditing}
              className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-xs h-8 px-3.5 rounded-lg shadow-xs transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit Profile
            </Button>
          )
        }
      />

      <div className="max-w-3xl mx-auto space-y-5 sm:space-y-6">
        <div className="bg-card text-card-foreground border border-border rounded-xl p-4 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors">
          <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
            <div className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 rounded-full bg-primary/10 ring-1 ring-primary/20 flex items-center justify-center text-primary font-bold text-lg sm:text-xl">
              {user.username.slice(0, 2).toUpperCase()}
            </div>

            <div className="min-w-0 flex-1">
              <h2 className="text-base sm:text-lg font-semibold text-foreground truncate">
                {user.username}
              </h2>

              <p className="text-xs text-muted-foreground break-all">
                {user.email}
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-medium rounded-full w-fit shrink-0 ${
              user.is_active
                ? "bg-success/10 text-success ring-1 ring-success/20"
                : "bg-muted text-muted-foreground ring-1 ring-border"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                user.is_active ? "bg-success" : "bg-muted-foreground/60"
              }`}
            />

            {user.is_active ? "Active" : "Inactive"}
          </span>
        </div>

        <form
          onSubmit={handleSave}
          className="bg-card text-card-foreground border border-border rounded-xl p-4 sm:p-6 shadow-xs space-y-5 sm:space-y-6 transition-colors"
        >
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Account Metadata
            </h3>

            {isEditing && (
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setIsEditing(false)}
                  disabled={isSaving}
                  className="h-7 px-2.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg"
                >
                  <X className="w-3 h-3 mr-1" />
                  Cancel
                </Button>

                <Button
                  type="submit"
                  disabled={isSaving}
                  className="h-7 px-2.5 text-xs bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg shadow-xs"
                >
                  <Save className="w-3 h-3 mr-1" />
                  {isSaving ? "Saving..." : "Save"}
                </Button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5 bg-muted/50 border border-border p-4 rounded-lg min-w-0">
              <div className="flex items-center gap-2 text-muted-foreground text-xs">
                <Hash className="w-3.5 h-3.5 shrink-0 text-primary" />
                <span>User ID</span>
              </div>

              <p className="text-xs font-mono text-foreground break-all">
                {user.id}
              </p>
            </div>

            <div className="space-y-1.5 bg-muted/50 border border-border p-4 rounded-lg min-w-0">
              <div className="flex items-center gap-2 text-muted-foreground text-xs">
                <UserCheck className="w-3.5 h-3.5 shrink-0 text-primary" />
                <span>Username</span>
              </div>

              {isEditing ? (
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-background border border-input rounded-lg px-2.5 py-1 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring font-medium"
                  required
                />
              ) : (
                <p className="text-xs font-medium text-foreground break-words">
                  {user.username}
                </p>
              )}
            </div>

            <div className="space-y-1.5 bg-muted/50 border border-border p-4 rounded-lg min-w-0">
              <div className="flex items-center gap-2 text-muted-foreground text-xs">
                <Mail className="w-3.5 h-3.5 shrink-0 text-primary" />
                <span>Email Address</span>
              </div>

              {isEditing ? (
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-background border border-input rounded-lg px-2.5 py-1 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring font-medium"
                  required
                />
              ) : (
                <p className="text-xs font-medium text-foreground break-all">
                  {user.email}
                </p>
              )}
            </div>

            <div className="space-y-1.5 bg-muted/50 border border-border p-4 rounded-lg min-w-0">
              <div className="flex items-center gap-2 text-muted-foreground text-xs">
                <Shield className="w-3.5 h-3.5 shrink-0 text-primary" />
                <span>Role</span>
              </div>

              <p className="text-xs font-medium text-foreground uppercase">
                {user.role}
              </p>
            </div>

            <div className="space-y-1.5 bg-muted/50 border border-border p-4 rounded-lg md:col-span-2 min-w-0">
              <div className="flex items-center gap-2 text-muted-foreground text-xs">
                <Award className="w-3.5 h-3.5 shrink-0 text-primary" />
                <span>Level</span>
              </div>

              <p className="text-xs font-medium text-foreground">
                {user.level || "N/A"}
              </p>
            </div>
          </div>

          <div className="border-t border-border pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px] text-muted-foreground font-mono">
            <div className="flex items-center gap-1.5">
              <Clock className="w-3 h-3 shrink-0 text-muted-foreground/70" />

              <span className="break-words">
                Created:{" "}
                {user.created_at
                  ? new Date(user.created_at).toLocaleString()
                  : "N/A"}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <Clock className="w-3 h-3 shrink-0 text-muted-foreground/70" />

              <span className="break-words">
                Updated:{" "}
                {user.updated_at
                  ? new Date(user.updated_at).toLocaleString()
                  : "N/A"}
              </span>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default UserDetailPage;
