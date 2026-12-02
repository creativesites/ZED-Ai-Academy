import { notFound } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { createClient } from "@/lib/supabase/server";
import { AcademyUnavailable } from "@/components/tenant/AcademyUnavailable";
import { DEFAULT_PRIMARY_COLOR } from "@/lib/brand";
import { getPublicTenant } from "@/lib/tenants/public";

export default async function TenantLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ domain: string }>;
}) {
  const { domain } = await params;
  const supabase = createClient();
  const { userId } = await auth();

  // Fetch tenant info from companies table
  const tenant = await getPublicTenant(domain);

  if (!tenant) {
    notFound();
  }

  // Handle Suspended Tenant Guard
  if (tenant.status === "suspended") {
    let isSuperAdmin = false;
    if (userId) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .maybeSingle();
      isSuperAdmin = profile?.role === "super_admin";
    }

    if (!isSuperAdmin) {
      return <AcademyUnavailable name={tenant.name} reason={tenant.suspended_reason} />;
    }
  }

  // Inject Custom Styling via CSS variables
  const primaryColor = tenant.primary_color || DEFAULT_PRIMARY_COLOR;

  return (
    <div style={{ "--primary-color": primaryColor } as React.CSSProperties} className="tenant-wrapper min-h-screen bg-slate-50">
      {/* Custom Tenant Header */}
      {/* <header className="p-4 border-b bg-white shadow-sm flex items-center justify-between sticky top-0 z-50">
        <div className="container mx-auto px-4 flex items-center justify-between">
          <div className="font-bold text-2xl tracking-tight text-slate-900 flex items-center gap-3">
            {tenant.logo_url && (
              <img src={tenant.logo_url} alt={tenant.name} className="h-8 w-auto rounded" />
            )}
            {tenant.name}
          </div>
        </div>
      </header> */}

      <main>
        {children}
      </main>
    </div>
  );
}
