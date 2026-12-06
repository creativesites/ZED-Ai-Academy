import { requireSuperAdmin } from "@/lib/auth/super-admin";
import { SuperAdminNav } from "@/components/superadmin/SuperAdminNav";

export default async function LegacyAdminLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireSuperAdmin();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      <SuperAdminNav adminName={profile.full_name || "Super Admin"} />
      <main className="flex-1">{children}</main>
    </div>
  );
}
