import { useParams, useNavigate } from "react-router-dom";
import {
  UserCheck,
  Shield,
  Mail,
  Hash,
  Clock,
  ArrowLeft,
  AlertCircle,
  Award,
} from "lucide-react";
import { useUserDetailQuery } from "@/api/user.api";
import { Button } from "@/components/ui/button";
import { UserAccountManager } from "@/components/custom/admin/UserAccountManager";
import { useAuthStore } from "@/store/auth.store";
import { normalizeRole } from "@/lib/roles";

export function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: user, isLoading, isError } = useUserDetailQuery(id || "");
  const isAdmin = normalizeRole(useAuthStore((s) => s.user?.role)) === "ADMIN";

  if (isLoading) {
    return (
      <div className="p-6 lg:p-8 flex items-center justify-center text-slate-500 transition-colors">
        <div className="flex items-center gap-2 text-xs font-mono">
          <div className="w-3.5 h-3.5 border-2 border-ntc-500 border-t-transparent rounded-full animate-spin" />
          Loading profile...
        </div>
      </div>
    );
  }

  if (isError || !user) {
    return (
      <div className="p-6 lg:p-8 flex flex-col items-center justify-center space-y-4 text-center transition-colors">
        <AlertCircle className="w-8 h-8 text-rose-500" />
        <h2 className="text-lg font-semibold text-slate-900">User Not Found</h2>
        <p className="text-xs text-slate-500">The requested profile could not be loaded.</p>
        <Button
          onClick={() => navigate(-1)}
          className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-medium text-xs h-8 px-3.5 rounded-md border border-slate-200 cursor-pointer transition-colors"
        >
          Go Back
        </Button>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 space-y-6 text-slate-900 transition-colors">
      <div className="flex items-center justify-between pb-4 border-b-2 border-ntc-700">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            className="h-8 w-8 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md border border-slate-200 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-xl font-bold text-ntc-800">User Profile</h1>
            <p className="text-xs text-slate-500 mt-0.5">Viewing account information</p>
          </div>
        </div>

      </div>

      <div className="max-w-5xl mx-auto space-y-6">
        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm flex items-center justify-between transition-colors">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-ntc-50 border border-ntc-100 flex items-center justify-center text-ntc-600 font-bold text-xl">
              {user.username.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">{user.username}</h2>
              <p className="text-xs text-slate-500">{user.email}</p>
            </div>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full ${user.is_active
                ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
                : "bg-slate-100 text-slate-600 border border-slate-200"
              }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${user.is_active ? "bg-emerald-500" : "bg-slate-400"}`} />
            {user.is_active ? "Active" : "Inactive"}
          </span>
        </div>

        <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm space-y-6 transition-colors">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Account Metadata</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5 bg-slate-50 border border-slate-200/80 p-4 rounded-lg">
              <div className="flex items-center gap-2 text-slate-500 text-xs">
                <Hash className="w-3.5 h-3.5 text-ntc-600" />
                <span>User ID</span>
              </div>
              <p className="text-xs font-mono text-slate-800">{user.id}</p>
            </div>

            <div className="space-y-1.5 bg-slate-50 border border-slate-200/80 p-4 rounded-lg">
              <div className="flex items-center gap-2 text-slate-500 text-xs">
                <UserCheck className="w-3.5 h-3.5 text-ntc-600" />
                <span>Username</span>
              </div>
              <p className="text-xs font-medium text-slate-800">{user.username}</p>
            </div>

            <div className="space-y-1.5 bg-slate-50 border border-slate-200/80 p-4 rounded-lg">
              <div className="flex items-center gap-2 text-slate-500 text-xs">
                <Mail className="w-3.5 h-3.5 text-ntc-600" />
                <span>Email Address</span>
              </div>
              <p className="text-xs font-medium text-slate-800">{user.email}</p>
            </div>

            <div className="space-y-1.5 bg-slate-50 border border-slate-200/80 p-4 rounded-lg">
              <div className="flex items-center gap-2 text-slate-500 text-xs">
                <Shield className="w-3.5 h-3.5 text-ntc-600" />
                <span>Role</span>
              </div>
              <p className="text-xs font-medium text-slate-800 uppercase">{user.role}</p>
            </div>

            <div className="space-y-1.5 bg-slate-50 border border-slate-200/80 p-4 rounded-lg md:col-span-2">
              <div className="flex items-center gap-2 text-slate-500 text-xs">
                <Award className="w-3.5 h-3.5 text-ntc-600" />
                <span>Level</span>
              </div>
              <p className="text-xs font-medium text-slate-800">{user.level || "N/A"}</p>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px] text-slate-500 font-mono">
            <div className="flex items-center gap-1.5">
              <Clock className="w-3 h-3 text-slate-400" />
              <span>Created: {user.created_at ? new Date(user.created_at).toLocaleString() : "N/A"}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="w-3 h-3 text-slate-400" />
              <span>Updated: {user.updated_at ? new Date(user.updated_at).toLocaleString() : "N/A"}</span>
            </div>
          </div>
        </section>

        {isAdmin && <UserAccountManager key={user.id} user={user} />}
      </div>
    </div>
  );
}

export default UserDetailPage;
