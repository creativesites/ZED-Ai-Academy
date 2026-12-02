"use server";

import { revalidatePath } from "next/cache";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { requireTenantAdmin } from "@/lib/tenants/access";
import { generateUniqueSlug } from "@/lib/utils";

export async function syncActiveOrganization() {
  const { userId, orgId } = await auth();
  if (!userId || !orgId) return null;

  const supabaseAdmin = createServiceClient();
  const { data: existing } = await supabaseAdmin.from("companies").select("id").eq("id", orgId).maybeSingle();
  
  if (existing) return existing;

  // Fetch from Clerk and sync
  const client = await clerkClient();
  const org = await client.organizations.getOrganization({ organizationId: orgId });
  
  if (org) {
    const slug = await generateUniqueSlug(supabaseAdmin, org.name, "companies", org.id);
    await supabaseAdmin.from("companies").upsert({
      id: org.id,
      name: org.name,
      slug: slug,
      logo_url: org.imageUrl,
      admin_id: org.createdBy,
    });
  }
}

export async function updateCompanySettings(formData: FormData) {
  const { userId, orgId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const tenantSlug = formData.get("tenant_slug") as string | null;
  const logoUrl = formData.get("logo_url") as string | null;
  const primaryColor = formData.get("primary_color") as string | null;
  const homeTemplate = formData.get("home_template") as string | null;
  const homeContent = formData.get("home_content") as string | null;

  const supabase = createServiceClient();

  // Resolve target company: tenantSlug takes precedence when editing a specific academy
  let targetCompanyId: string | null = null;
  if (tenantSlug) {
    const { data: targetCompany } = await supabase
      .from("companies")
      .select("id")
      .eq("slug", tenantSlug)
      .maybeSingle();
    targetCompanyId = targetCompany?.id ?? null;
  } else if (orgId) {
    targetCompanyId = orgId;
  }

  // Branding is owner / company admin / platform super admin only (teachers can't change it).
  if (targetCompanyId) {
    try {
      await requireTenantAdmin(targetCompanyId);
    } catch {
      targetCompanyId = null;
    }
  }

  if (!targetCompanyId) {
    throw new Error("No active organization or authorized academy selected.");
  }
  
  const updates: any = {};
  if (logoUrl !== null) updates.logo_url = logoUrl;
  if (primaryColor !== null) {
    if (!/^#[0-9a-fA-F]{6}$/.test(primaryColor)) throw new Error("Brand colour must be a hex colour like #075BEB.");
    updates.primary_color = primaryColor;
  }
  if (logoUrl !== null && logoUrl !== "" && !/^https:\/\//.test(logoUrl)) {
    throw new Error("Logo must be an https URL.");
  }
  if (homeTemplate !== null) updates.home_template = homeTemplate;
  if (homeContent !== null) {
    if (homeContent.length > 200_000) throw new Error("Homepage content is too large.");
    try {
      const parsed = JSON.parse(homeContent);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) updates.home_content = parsed;
    } catch {
      throw new Error("Homepage content could not be read.");
    }
  }

  if (Object.keys(updates).length > 0) {
    const { data: company, error } = await supabase
      .from("companies")
      .update(updates)
      .eq("id", targetCompanyId)
      .select("slug")
      .single();

    if (error) {
      throw new Error(error.message);
    }

    if (company?.slug) {
      revalidatePath(`/academy/${company.slug}`);
      revalidatePath(`/academy/${company.slug}/admin/settings`);
      revalidatePath(`/academy/${company.slug}/admin/settings/site`);
    }
  }

  revalidatePath("/creator/settings");
}
