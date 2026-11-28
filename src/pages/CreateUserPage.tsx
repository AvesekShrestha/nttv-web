import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { UserPlus, Shield, Layers, Mail, User, Lock, ArrowLeft } from "lucide-react";
import { ErrorAlert } from "@/components/custom/ErrorAlert";
import { Button } from "@/components/ui/button";
import { useCreateStaffMutation } from "@/api/user.api";
import type { CreateStaffDTO } from "@/types/user.type";

export function CreateUserPage() {
  const navigate = useNavigate();
  const createStaffMutation = useCreateStaffMutation();

  const [formData, setFormData] = useState<CreateStaffDTO>({
    username: "",
    email: "",
    password: "",
    role: "AGENT",
    level: "L1",
  });

  const isAgentRole = formData.role === "AGENT";

  const handleRoleChange = (newRole: string) => {
    setFormData((prev) => ({
      ...prev,
      role: newRole,
      level: newRole === "AGENT" ? "L1" : null,
    }));
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const payload = {
      ...formData,
      level: isAgentRole ? formData.level : null,
    };

    createStaffMutation.mutate(payload, {
      onSuccess: () => {
        navigate("/dashboard/users");
      },
    });
  };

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
            <h1 className="text-xl font-bold text-ntc-800">Create New User</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Provision staff accounts and assign role-based permissions
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-white border border-slate-200/80 rounded-lg p-5 shadow-sm space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-600 flex items-center gap-2">
              <User className="w-4 h-4 text-ntc-500" /> Username
            </label>
            <input
              type="text"
              required
              placeholder="e.g. agent_john"
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              className="w-full h-11 px-4 rounded-lg border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-ntc-500 font-medium transition-all"
            />
          </div>

          <div className="bg-white border border-slate-200/80 rounded-lg p-5 shadow-sm space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-600 flex items-center gap-2">
              <Mail className="w-4 h-4 text-ntc-500" /> Email Address
            </label>
            <input
              type="email"
              required
              placeholder="e.g. john.doe@company.com"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full h-11 px-4 rounded-lg border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-ntc-500 font-medium transition-all"
            />
          </div>

          <div className="bg-white border border-slate-200/80 rounded-lg p-5 shadow-sm space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-600 flex items-center gap-2">
              <Lock className="w-4 h-4 text-ntc-500" /> Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="w-full h-11 px-4 rounded-lg border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-ntc-500 font-medium transition-all"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="bg-white border border-slate-200/80 rounded-lg p-5 shadow-sm space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-600 flex items-center gap-2">
                <Shield className="w-4 h-4 text-ntc-500" /> User Role
              </label>
              <select
                value={formData.role}
                onChange={(e) => handleRoleChange(e.target.value)}
                className="w-full h-11 px-4 rounded-lg border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-ntc-500 font-medium cursor-pointer transition-all"
              >
                <option value="ADMIN" className="bg-white text-slate-800 py-1">ADMIN</option>
                <option value="SUPERVISOR" className="bg-white text-slate-800 py-1">SUPERVISOR</option>
                <option value="AGENT" className="bg-white text-slate-800 py-1">AGENT</option>
                <option value="STAFF" className="bg-white text-slate-800 py-1">STAFF</option>
                <option value="CUSTOMER" className="bg-white text-slate-800 py-1">CUSTOMER</option>
              </select>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-lg p-5 shadow-sm space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-600 flex items-center gap-2">
                <Layers className="w-4 h-4 text-ntc-500" /> Agent Level
              </label>
              <select
                disabled={!isAgentRole}
                value={isAgentRole ? formData.level || "L1" : ""}
                onChange={(e) => setFormData({ ...formData, level: e.target.value })}
                className={`w-full h-11 px-4 rounded-lg border text-sm font-medium transition-all ${!isAgentRole
                  ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"
                  : "bg-slate-50 border-slate-200 focus:outline-none focus:ring-2 focus:ring-ntc-500 cursor-pointer"
                  }`}
              >
                {isAgentRole ? (
                  <>
                    <option value="L1" className="bg-white text-slate-800 py-1">Level 1 (L1)</option>
                    <option value="L2" className="bg-white text-slate-800 py-1">Level 2 (L2)</option>
                    <option value="L3" className="bg-white text-slate-800 py-1">Level 3 (L3)</option>
                  </>
                ) : (
                  <option value="" className="bg-white text-slate-800 py-1">N/A (Agents Only)</option>
                )}
              </select>
            </div>
          </div>

          <ErrorAlert error={createStaffMutation.error} />

          <div className="flex items-center justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate("/dashboard/users")}
              className="cursor-pointer h-10 px-5 text-xs font-medium"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createStaffMutation.isPending}
              className="gap-2 bg-ntc-700 hover:bg-ntc-800 text-white font-medium h-10 px-6 text-xs cursor-pointer shadow-sm"
            >
              <UserPlus className="w-4 h-4" />
              {createStaffMutation.isPending ? "Creating User..." : "Create User"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateUserPage;
