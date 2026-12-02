import { loadSiteAdmin, homeDraft } from "@/lib/site/server/admin";
import { SiteStudio, type StudioPage } from "@/components/site-studio/SiteStudio";

export const metadata = { title: "Site Studio" };

export default async function SiteStudioPage({
  params,
  searchParams,
}: {
  params: Promise<{ domain: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { domain } = await params;
  const { page } = await searchParams;
  const data = await loadSiteAdmin(domain);
  const { tenant, pages } = data;

  const home = pages.find((p) => p.slug === "");
  const initialPages: StudioPage[] = [
    {
      slug: "",
      title: "Home",
      exists: Boolean(home),
      showInNav: true,
      draft: homeDraft(data),
      published: home?.published ?? null,
      seo: home?.seo ?? { title: "", description: "", image: "" },
    },
    ...pages
      .filter((p) => p.slug !== "")
      .map((p) => ({ slug: p.slug, title: p.title, exists: true, showInNav: p.showInNav, draft: p.draft, published: p.published, seo: p.seo })),
  ];

  const v1 = tenant.home_content;
  const hasV1 = Boolean(v1 && typeof v1 === "object" && Object.keys(v1 as object).length > 0);

  return (
    <SiteStudio
      tenantSlug={tenant.slug}
      academyName={tenant.name}
      initialPages={initialPages}
      initialSlug={page ?? ""}
      ctx={data.ctx}
      hasV1={hasV1}
    />
  );
}
