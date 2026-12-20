import { useEffect, useRef, useState, type ReactNode, type SubmitEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  Award,
  Check,
  Clock,
  Copy,
  Edit3,
  Mail,
  Save,
  Shield,
  UserCheck,
  X,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { useUpdateUserMutation, useUserDetailQuery } from "@/api/user.api";
import type { BreadcrumbItem } from "@/components/custom/Breadcrumbs";
import { PageHeader } from "@/components/custom/PageHeader";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/date.formater";
import { copyTextToClipboard } from "@/lib/utils";
import { useAuthStore } from "@/store/auth.store";

const inputClass =
  "w-full rounded-lg border border-input bg-background px-2.5 py-1.5 text-base font-medium text-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20 disabled:opacity-60 sm:py-1 sm:text-xs";

const formatTimestamp = (iso?: string | null) =>
  iso && !Number.isNaN(Date.parse(iso)) ? formatDateTime(iso) : "N/A";

const getInitials = (name: string) => {
  const parts = name.trim().split(/[\s._-]+/).filter(Boolean);
  return parts.length > 1
    ? (parts[0][0] + parts[1][0]).toUpperCase()
    : (parts[0]?.slice(0, 2) || "U").toUpperCase();
};

const StatusBadge = ({ active }: { active: boolean }) => (
  <span
    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ${
      active
        ? "bg-success/10 text-success ring-success/20"
        : "bg-muted text-muted-foreground ring-border"
    }`}
  >
    <span
      aria-hidden="true"
      className={`h-1.5 w-1.5 rounded-full ${active ? "bg-success" : "bg-muted-foreground/60"}`}
    />
    {active ? "Active" : "Inactive"}
  </span>
);

function MetaTile({
  icon: Icon,
  label,
  htmlFor,
  editing,
  children,
}: {
  icon: LucideIcon;
  label: string;
  htmlFor?: string;
  editing?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`min-w-0 space-y-1.5 rounded-lg border p-4 transition-colors ${
        editing ? "border-primary/40 bg-muted/30 ring-1 ring-primary/15" : "border-border bg-muted/50"
      }`}
    >
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-primary" />
        {htmlFor ? <label htmlFor={htmlFor}>{label}</label> : <span>{label}</span>}
      </div>
      {children}
    </div>
  );
}

export function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const currentUser = useAuthStore((state) => state.user);
  const isSelf = Boolean(id && currentUser?.id === id);
  const isAdmin = currentUser?.role?.toUpperCase() === "ADMIN";
  const backTo = isAdmin ? "/dashboard/users" : "/dashboard";

  const [isEditing, setIsEditing] = useState(false);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [copiedId, setCopiedId] = useState(false);
  const copyTimerRef = useRef<number | undefined>(undefined);

  const { data: user, isLoading, isError } = useUserDetailQuery(id || "");
  const updateUserMutation = useUpdateUserMutation();
  const isSaving = updateUserMutation.isPending;

  useEffect(() => {
    setIsEditing(false);
    setCopiedId(false);
    return () => window.clearTimeout(copyTimerRef.current);
  }, [id]);

  const crumbLabel = user?.username ?? (isLoading ? "Loading..." : "Not Found");
  const breadcrumbs: BreadcrumbItem[] = isAdmin
    ? [
        { label: "Dashboard", to: "/dashboard" },
        { label: "Users", to: "/dashboard/users" },
        { label: crumbLabel },
      ]
    : [
        { label: "Dashboard", to: "/dashboard" },
        { label: isSelf ? "My Profile" : crumbLabel },
      ];

  const trimmedUsername = username.trim();
  const trimmedEmail = email.trim();
  const hasChanges = Boolean(
    user && (trimmedUsername !== user.username || trimmedEmail !== user.email),
  );

  const handleCopyId = async () => {
    if (!user?.id || !(await copyTextToClipboard(user.id))) return;
    setCopiedId(true);
    window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedId(false), 1500);
  };

  const handleStartEditing = () => {
    if (!user || !isSelf) return;
    setUsername(user.username);
    setEmail(user.email);
    setIsEditing(true);
  };

  const handleSave = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!id || !isSelf || isSaving) return;
    if (!trimmedUsername || !trimmedEmail) {
      toast.error("Username and email are required");
      return;
    }
    if (!hasChanges) return setIsEditing(false);

    updateUserMutation.mutate(
      { userId: id, payload: { username: trimmedUsername, email: trimmedEmail } },
      { onSuccess: () => setIsEditing(false) },
    );
  };

  if (isLoading) {
    return (
      <div className="flex min-h-full min-w-0 flex-col bg-background text-foreground transition-colors">
        <PageHeader title="" breadcrumbs={breadcrumbs} showBack backTo={backTo} isLoading />
        <div role="status" className="flex flex-1 items-center justify-center p-4 text-muted-foreground sm:p-6 lg:p-8">
          <div className="flex items-center gap-2 font-mono text-xs">
            <div aria-hidden="true" className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            Loading profile...
          </div>
        </div>
      </div>
    );
  }

  if (isError || !user) {
    return (
      <div className="flex min-h-full min-w-0 flex-col bg-background text-foreground transition-colors">
        <PageHeader title="User Not Found" breadcrumbs={breadcrumbs} showBack backTo={backTo} />
        <div className="flex flex-1 flex-col items-center justify-center space-y-4 p-4 text-center sm:p-6 lg:p-8">
          <AlertCircle className="h-8 w-8 text-destructive" />
          <h2 className="text-lg font-semibold">User Not Found</h2>
          <p className="text-xs text-muted-foreground">The requested profile could not be loaded.</p>
          <Button type="button" variant="secondary" onClick={() => navigate(backTo)} className="h-8 rounded-lg border border-border px-3.5 text-xs font-medium">
            {isAdmin ? "Back to Users" : "Back to Dashboard"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-full min-w-0 flex-col bg-background text-foreground transition-colors">
      <PageHeader
        title={user.username}
        breadcrumbs={breadcrumbs}
        showBack
        backTo={backTo}
        badge={<StatusBadge active={user.is_active} />}
      />

      <div className="w-full min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-3xl space-y-5 sm:space-y-6">
          {/* Summary Card */}
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xs transition-colors sm:flex-row sm:items-center sm:p-6">
            <div className="flex min-w-0 flex-1 items-center gap-3.5 sm:gap-4">
              <div
                aria-hidden="true"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-lg font-bold text-primary ring-1 ring-primary/20 sm:h-14 sm:w-14 sm:text-xl"
              >
                {getInitials(user.username || "U")}
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <h2 className="truncate text-base font-semibold sm:text-lg">{user.username}</h2>
                <div className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-border/80 bg-muted/50 px-2 py-0.5">
                  <code className="truncate font-mono text-[11px] text-muted-foreground">{user.id}</code>
                  <button
                    type="button"
                    onClick={handleCopyId}
                    aria-label={copiedId ? "User ID copied" : "Copy user ID"}
                    title="Copy User ID"
                    className="shrink-0 rounded-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {copiedId ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <StatusBadge active={user.is_active} />
              {isSelf && !isEditing && (
                <Button type="button" onClick={handleStartEditing} className="h-8 gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-medium text-primary-foreground shadow-xs hover:bg-primary/90">
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Profile
                </Button>
              )}
            </div>
          </div>

          {/* Account Metadata */}
          <form onSubmit={handleSave} className="space-y-5 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xs transition-colors sm:space-y-6 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Account Metadata
              </h3>

              {isEditing && (
                <div className="flex shrink-0 items-center gap-2">
                  <Button type="button" variant="ghost" onClick={() => setIsEditing(false)} disabled={isSaving} className="h-8 rounded-lg px-3 text-xs text-muted-foreground hover:bg-muted hover:text-foreground">
                    <X className="mr-1 h-3.5 w-3.5" />
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSaving || !trimmedUsername || !trimmedEmail || !hasChanges} className="h-8 rounded-lg bg-primary px-3.5 text-xs text-primary-foreground shadow-xs hover:bg-primary/90">
                    <Save className="mr-1 h-3.5 w-3.5" />
                    {isSaving ? "Saving..." : "Save"}
                  </Button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <MetaTile icon={UserCheck} label="Username" htmlFor={isEditing ? "profile-username" : undefined} editing={isEditing}>
                {isEditing ? (
                  <input id="profile-username" type="text" autoFocus value={username} onChange={(e) => setUsername(e.target.value)} disabled={isSaving} autoComplete="username" className={inputClass} required />
                ) : (
                  <p className="wrap-break-word text-xs font-medium">{user.username}</p>
                )}
              </MetaTile>

              <MetaTile icon={Mail} label="Email Address" htmlFor={isEditing ? "profile-email" : undefined} editing={isEditing}>
                {isEditing ? (
                  <input id="profile-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={isSaving} autoComplete="email" className={inputClass} required />
                ) : (
                  <p className="break-all text-xs font-medium">{user.email}</p>
                )}
              </MetaTile>

              <MetaTile icon={Shield} label="Role">
                <p className="text-xs font-medium uppercase">{user.role}</p>
              </MetaTile>

              <MetaTile icon={Award} label="Level">
                <p className="text-xs font-medium">{user.level || "N/A"}</p>
              </MetaTile>
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-border pt-4 font-mono text-[11px] text-muted-foreground sm:grid-cols-2">
              <div className="flex items-center gap-1.5">
                <Clock aria-hidden="true" className="h-3 w-3 shrink-0 text-muted-foreground/70" />
                <span className="wrap-break-word">Created: {formatTimestamp(user.created_at)}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock aria-hidden="true" className="h-3 w-3 shrink-0 text-muted-foreground/70" />
                <span className="wrap-break-word">Updated: {formatTimestamp(user.updated_at)}</span>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default UserDetailPage;
