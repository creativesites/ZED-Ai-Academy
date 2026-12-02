import Link from "next/link";
import { ArrowUpRight, Building2, Globe, LifeBuoy, Palette, PenLine, UserPlus, Users, Video } from "lucide-react";
import { loadSiteAdmin, homeDraft, homeStatus } from "@/lib/site/server/admin";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { ScaledPreview } from "@/components/tenant/settings/ScaledPreview";
import { SettingsGroup, SettingsRow, SettingsShell, StatusPill } from "@/components/tenant/settings/SettingsUI";
import { FONT_STYLES } from "@/lib/site/brand";
import { BRAND } from "@/lib/brand";

export const metadata = { title: "Settings" };

export default async function AcademySettingsHub({ params }: { params: Promise<{ domain: string }> }) {
  const { domain } = await params;
  const data = await loadSiteAdmin(domain);
  const { tenant, brand, ctx, pages } = data;
  const base = `/academy/${tenant.slug}/admin`;
  const status = homeStatus(pages);
  const home = pages.find((p) => p.slug === "");
  const preview = home?.published ?? homeDraft(data);
  const profileBits = [brand.contact.whatsapp && "WhatsApp", brand.contact.email && "email", brand.tagline && "tagline"].filter(Boolean);

  return (
    <SettingsShell title="Settings" description={`Everything about how ${tenant.name} looks and works.`}>
      {/* Website: the one thing most owners come here for. */}
      <section className="relative mb-9 overflow-hidden rounded-3xl bg-ink text-white shadow-[0_30px_60px_-30px_rgb(9_21_43/0.6)]">
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: "radial-gradient(90% 70% at 100% 0%, rgb(7 91 235 / 0.45), transparent 60%), radial-gradient(60% 60% at 0% 100%, rgb(101 0 245 / 0.25), transparent 70%)" }}
          aria-hidden
        />
        <div className="relative grid gap-6 p-5 sm:p-7 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] md:items-center md:gap-8">
          <div className="order-last md:order-first">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-white/60">Your website</span>
              <StatusPill status={status} />
            </div>
            <h2 className="mt-3 font-heading text-2xl leading-tight font-bold tracking-tight sm:text-[28px]">
              Build pages your students will love
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-white/65">
              Stack ready-made sections that fill themselves with your courses, classes and team.
            </p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link
                href={`${base}/settings/site`}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-ink shadow-sm transition hover:bg-white/90"
              >
                <PenLine className="size-4" aria-hidden />
                Open Site Studio
              </Link>
              <a
                href={`/academy/${tenant.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold text-white/85 ring-1 ring-white/20 transition hover:bg-white/10"
              >
                View site
                <ArrowUpRight className="size-4" aria-hidden />
              </a>
            </div>
          </div>
          <Link
            href={`${base}/settings/site`}
            aria-label="Open Site Studio"
            className="group block overflow-hidden rounded-2xl bg-white ring-1 ring-white/15 transition-transform duration-300 hover:-translate-y-0.5"
          >
            <div className="flex h-7 items-center gap-1.5 border-b border-slate-200 bg-slate-50 px-3" aria-hidden>
              <span className="size-2 rounded-full bg-slate-300" />
              <span className="size-2 rounded-full bg-slate-300" />
              <span className="size-2 rounded-full bg-slate-300" />
              <span className="ml-2 truncate text-[10px] text-slate-400">{tenant.slug}.{BRAND.domain}</span>
            </div>
            <ScaledPreview width={1280} maxHeight={230}>
              <SiteRenderer page={{ ...preview, content: preview.content.slice(0, 2) }} ctx={ctx} />
            </ScaledPreview>
          </Link>
        </div>
      </section>

      <div className="grid gap-x-6 lg:grid-cols-2">
        <SettingsGroup label="Your academy">
          <SettingsRow
            href={`${base}/settings/brand`}
            icon={Palette}
            title="Brand kit"
            description={`Logo, colour, ${FONT_STYLES[brand.font].label.toLowerCase()} fonts`}
            trailing={<span className="size-5 shrink-0 rounded-full ring-2 ring-white shadow-[0_0_0_1px_rgb(9_21_43/0.12)]" style={{ background: data.primaryColor }} aria-hidden />}
          />
          <SettingsRow
            href={`${base}/settings/profile`}
            icon={Building2}
            tone="violet"
            title="Academy profile"
            description={profileBits.length ? `Tagline, contact and social links` : "Add your tagline and how to reach you"}
          />
          <SettingsRow href={`${base}/settings/site`} icon={Globe} tone="emerald" title="Website" description={`${pages.filter((p) => p.published).length || 1} page${pages.filter((p) => p.published).length > 1 ? "s" : ""}, sections, SEO`} />
        </SettingsGroup>

        <SettingsGroup label="Students and teaching">
          <SettingsRow href={`${base}/enrollments`} icon={UserPlus} tone="amber" title="Joining and enrolment" description="Invite students, join link, approvals" />
          <SettingsRow href={`${base}/live-sessions`} icon={Video} tone="rose" title="Live sessions" description="Availability and reminders" />
          <SettingsRow href={`${base}/staff`} icon={Users} tone="slate" title="Staff and roles" description="Teachers, admins and the staff join code" />
        </SettingsGroup>
      </div>

      <SettingsGroup
        label="Help"
        footer={
          <>
            To transfer ownership or close this academy, email {BRAND.supportEmail} from the owner&apos;s account. We&apos;ll confirm
            before anything changes.
          </>
        }
      >
        <SettingsRow href={`mailto:${BRAND.supportEmail}?subject=${encodeURIComponent(`Academy: ${tenant.name}`)}`} external icon={LifeBuoy} tone="slate" title="Contact support" description={BRAND.supportEmail} />
      </SettingsGroup>
    </SettingsShell>
  );
}
