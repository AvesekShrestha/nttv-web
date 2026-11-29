import { User, Mail, Shield, Layers, Calendar, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/store/auth.store";
import { normalizeRole } from "@/lib/roles";
import { formatDateTime } from "@/lib/ticket-ui";

function Row({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 text-sm">
      <span className="flex items-center gap-2 text-slate-500">
        <Icon className="w-4 h-4" /> {label}
      </span>
      <span className="font-medium text-slate-900 text-right">{value}</span>
    </div>
  );
}

export function SettingsPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  return (
    <div className="p-6 lg:p-8 space-y-6 text-slate-900 transition-colors">
      <header className="pb-4 border-b-2 border-ntc-700">
        <h1 className="text-xl font-bold text-ntc-800">Settings</h1>
        <p className="text-xs text-slate-500 mt-1">Your account details and preferences.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-5xl">
        <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-sm font-bold text-ntc-800 mb-2">Profile</h2>
          <div className="divide-y divide-slate-100">
            <Row icon={User} label="Username" value={user?.username ?? "—"} />
            <Row icon={Mail} label="Email" value={user?.email ?? "—"} />
            <Row icon={Shield} label="Role" value={normalizeRole(user?.role)} />
            <Row icon={Layers} label="Level" value={user?.level ?? "—"} />
            <Row
              icon={Calendar}
              label="Member since"
              value={<span className="font-mono text-xs">{formatDateTime(user?.created_at)}</span>}
            />
          </div>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-ntc-800">Session</h2>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">Sign out</p>
              <p className="text-xs text-slate-500">
                Only one active session is allowed per account.
              </p>
            </div>
            <Button
              variant="outline"
              onClick={async () => {
                await logout();
                navigate("/login", { replace: true });
              }}
              className="text-xs h-9 px-3 text-rose-600 border-rose-200 cursor-pointer"
            >
              <LogOut className="w-4 h-4 mr-1.5" /> Log out
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}

export default SettingsPage;
