import { useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  Briefcase,
  Check,
  Eye,
  EyeOff,
  Headphones,
  Layers,
  Lock,
  Mail,
  ShieldCheck,
  User,
  UserPlus,
  type LucideIcon,
} from "lucide-react";

import { useCreateStaffMutation } from "@/api/user.api";
import type { BreadcrumbItem } from "@/components/custom/Breadcrumbs";
import { ErrorAlert } from "@/components/custom/ErrorAlert";
import { PageHeader } from "@/components/custom/PageHeader";
import { Button } from "@/components/ui/button";
import type { CreateStaffDTO } from "@/types/user.type";

interface RoleOption {
  value: string;
  label: string;
  description: string;
  icon: LucideIcon;
}

const ROLE_OPTIONS: ReadonlyArray<RoleOption> = [
  {
    value: "ADMIN",
    label: "Admin",
    description: "Full system access, reports, and user management",
    icon: ShieldCheck,
  },
  {
    value: "AGENT",
    label: "Agent",
    description: "Handles, resolves, and escalates support tickets",
    icon: Headphones,
  },
  {
    value: "STAFF",
    label: "Staff",
    description: "Internal employee who submits and tracks tickets",
    icon: Briefcase,
  },
  {
    value: "CUSTOMER",
    label: "Customer",
    description: "Standard user portal access for ticket requests",
    icon: User,
  },
];

const AGENT_LEVELS = ["L1", "L2", "L3"] as const;

const BREADCRUMBS: BreadcrumbItem[] = [
  { label: "Dashboard", to: "/dashboard" },
  { label: "Users", to: "/dashboard/users" },
  { label: "New User" },
];

const getInitials = (name: string): string => {
  const parts = name
    .trim()
    .split(/[\s._-]+/)
    .filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
};

const getErrorMessage = (error: unknown): string => {
  if (!error) return "Failed to create user. Please try again.";

  if (typeof error === "object" && "response" in error) {
    const res = (
      error as {
        response?: {
          status?: number;
          data?: { detail?: unknown; message?: unknown };
        };
      }
    ).response;

    const raw =
      typeof res?.data?.message === "string"
        ? res.data.message
        : typeof res?.data?.detail === "string"
          ? res.data.detail
          : "";

    if (raw.includes("users_username_key")) {
      return "A user with this username already exists.";
    }
    if (raw.includes("users_email_key")) {
      return "A user with this email already exists.";
    }

    if (res?.status && res.status >= 400 && res.status < 500 && raw.trim()) {
      return raw;
    }
  }

  return "Failed to create user. Please try again.";
};

export function CreateUserPage() {
  const navigate = useNavigate();
  const createStaffMutation = useCreateStaffMutation();

  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState<CreateStaffDTO>({
    username: "",
    email: "",
    password: "",
    role: "AGENT",
    level: "L1",
  });

  const isAgentRole = formData.role === "AGENT";
  const selectedRoleMeta =
    ROLE_OPTIONS.find((r) => r.value === formData.role) ?? ROLE_OPTIONS[1];
  const initials = useMemo(
    () => getInitials(formData.username),
    [formData.username],
  );

  const handleRoleChange = (newRole: string) => {
    setFormData((prev) => ({
      ...prev,
      role: newRole,
      level: newRole === "AGENT" ? prev.level || "L1" : null,
    }));
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const payload: CreateStaffDTO = {
      ...formData,
      username: formData.username.trim(),
      email: formData.email.trim(),
      level: isAgentRole ? formData.level || "L1" : null,
    };

    createStaffMutation.mutate(payload, {
      onSuccess: () => {
        navigate("/dashboard/users");
      },
    });
  };

  return (
    <div className="flex min-h-full min-w-0 flex-col bg-background text-foreground transition-colors">
      <PageHeader
        title="Create New User"
        breadcrumbs={BREADCRUMBS}
        showBack
        backTo="/dashboard/users"
      />

      <main className="w-full flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <form
          onSubmit={handleSubmit}
          autoComplete="off"
          className="mx-auto grid max-w-5xl grid-cols-1 items-start gap-6 lg:grid-cols-3"
        >
          {/* Main Form */}
          <div className="rounded-xl border border-border bg-card text-card-foreground shadow-xs lg:col-span-2">
            {/* Section 1: Account Details */}
            <div className="space-y-5 p-5 sm:p-6">
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Account details
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Sign-in credentials for the new user.
                </p>
              </div>

              {createStaffMutation.isError && (
                <ErrorAlert>
                  {getErrorMessage(createStaffMutation.error)}
                </ErrorAlert>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="create-user-username"
                    className="block text-xs font-medium text-foreground"
                  >
                    Username
                  </label>
                  <div className="relative">
                    <User
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    />
                    <input
                      id="create-user-username"
                      type="text"
                      required
                      autoComplete="off"
                      placeholder="agent_john"
                      value={formData.username}
                      onChange={(e) =>
                        setFormData({ ...formData, username: e.target.value })
                      }
                      className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="create-user-email"
                    className="block text-xs font-medium text-foreground"
                  >
                    Email address
                  </label>
                  <div className="relative">
                    <Mail
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    />
                    <input
                      id="create-user-email"
                      type="email"
                      required
                      autoComplete="off"
                      placeholder="john.doe@company.com"
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="create-user-password"
                  className="block text-xs font-medium text-foreground"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  />
                  <input
                    id="create-user-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    placeholder="Enter password"
                    value={formData.password}
                    onChange={(e) =>
                      setFormData({ ...formData, password: e.target.value })
                    }
                    className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-10 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Section 2: Role & Access */}
            <div className="space-y-5 border-t border-border p-5 sm:p-6">
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Role &amp; permissions
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Choose what this account can access in the portal.
                </p>
              </div>

              <div
                role="radiogroup"
                aria-label="User role"
                className="grid grid-cols-1 gap-3 sm:grid-cols-2"
              >
                {ROLE_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  const selected = formData.role === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => handleRoleChange(option.value)}
                      className={`group flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        selected
                          ? "border-primary bg-primary/5 ring-1 ring-primary/25"
                          : "border-border bg-background/60 hover:bg-accent/60"
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                          selected
                            ? "border-primary/20 bg-primary text-primary-foreground"
                            : "border-border bg-muted text-muted-foreground group-hover:text-foreground"
                        }`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-foreground">
                            {option.label}
                          </span>
                          {selected && (
                            <Check
                              className="h-4 w-4 shrink-0 text-primary"
                              aria-hidden="true"
                            />
                          )}
                        </span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                          {option.description}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {isAgentRole && (
                <div className="space-y-2 rounded-xl border border-border bg-muted/40 p-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                    <Layers
                      className="h-4 w-4 text-primary"
                      aria-hidden="true"
                    />
                    Agent level
                  </div>
                  <div
                    role="radiogroup"
                    aria-label="Agent level"
                    className="grid grid-cols-3 gap-2"
                  >
                    {AGENT_LEVELS.map((tier) => {
                      const active = (formData.level || "L1") === tier;
                      return (
                        <button
                          key={tier}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() =>
                            setFormData({ ...formData, level: tier })
                          }
                          className={`rounded-lg border px-3 py-2 text-center text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                            active
                              ? "border-primary bg-card text-foreground shadow-xs ring-1 ring-primary/25"
                              : "border-border bg-transparent text-muted-foreground hover:bg-card/60 hover:text-foreground"
                          }`}
                        >
                          {tier}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Footer Actions */}
            <div className="flex flex-col-reverse gap-2.5 border-t border-border bg-muted/30 px-5 py-4 sm:flex-row sm:items-center sm:justify-end sm:px-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate("/dashboard/users")}
                disabled={createStaffMutation.isPending}
                className="h-9 px-4 text-xs font-medium"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createStaffMutation.isPending}
                className="h-9 gap-2 bg-primary px-5 text-xs font-medium text-primary-foreground shadow-xs hover:opacity-90"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                {createStaffMutation.isPending ? "Creating User..." : "Create User"}
              </Button>
            </div>
          </div>

          {/* Live Summary Rail */}
          <aside className="rounded-xl border border-border bg-card p-5 shadow-xs lg:sticky lg:top-[4.5rem]">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Account Preview
            </p>

            <div className="mt-4 flex items-center gap-3">
              <div
                aria-hidden="true"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-sm font-semibold text-primary-foreground ring-2 ring-border"
              >
                {initials || <User className="h-5 w-5" />}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {formData.username.trim() || "New user"}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {formData.email.trim() || "email@company.com"}
                </p>
              </div>
            </div>

            <dl className="mt-5 space-y-3 border-t border-border pt-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Role</dt>
                <dd className="rounded-full bg-primary/10 px-2.5 py-0.5 font-medium text-primary ring-1 ring-primary/20">
                  {selectedRoleMeta.label}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Agent level</dt>
                <dd className="font-medium text-foreground">
                  {isAgentRole ? formData.level || "L1" : "Not applicable"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Password</dt>
                <dd className="font-medium text-foreground">
                  {formData.password ? "Entered" : "Not set"}
                </dd>
              </div>
            </dl>
          </aside>
        </form>
      </main>
    </div>
  );
}

export default CreateUserPage;
