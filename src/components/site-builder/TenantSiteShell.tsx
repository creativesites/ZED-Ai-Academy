"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  X,
  GraduationCap,
  LayoutDashboard,
  Settings,
  ArrowUpRight,
  Globe,
  Mail,
  Phone,
  MapPin,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  resolveSiteHref,
  type FontPairing,
  type TenantSiteRecord,
} from "@/lib/site-builder/types";
import { TenantUserButton } from "@/components/tenant/TenantUserButton";
import { TenantAcademySwitcher } from "@/components/tenant/TenantAcademySwitcher";
import { joinTenantBySlug } from "@/actions/tenants";

interface TenantSiteShellProps {
  tenant: {
    id: string;
    name: string;
    slug: string;
    logo_url: string | null;
    primary_color: string | null;
  };
  site: TenantSiteRecord;
  userId?: string | null;
  role?: string | null;
  isMember?: boolean;
  children: React.ReactNode;
}

const FONT_CLASS_MAP: Record<FontPairing, string> = {
  modern: "font-sans",
  editorial: "[&_h1]:font-serif [&_h2]:font-serif [&_h3]:font-serif font-sans",
  technical: "font-sans [&_.site-eyebrow]:font-mono",
  heritage: "font-serif [&_p]:font-sans [&_input]:font-sans [&_button]:font-sans",
  minimal: "font-sans tracking-[-0.01em]",
};

export function TenantSiteShell({
  tenant,
  site,
  userId,
  role,
  isMember = false,
  children,
}: TenantSiteShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const { theme, header_config: header, footer_config: footer, contact_info: contact } = site;
  const brandColor = theme.primaryColor || tenant.primary_color || "#075BEB";
  const isDarkSurface = theme.surfaceMode === "dark";
  const isWarmSurface = theme.surfaceMode === "warm";

  const isAdmin = role === "admin" || role === "super_admin" || role === "company_admin";
  const isStaff = isAdmin || role === "teacher" || role === "instructor";

  const signInUrl = `/sign-in?redirect_url=/academy/${tenant.slug}/classroom`;
  const signUpUrl = `/sign-up?role=student&tenant=${tenant.slug}`;

  const logoSrc = isDarkSurface && theme.logoDarkUrl ? theme.logoDarkUrl : tenant.logo_url;
  const radiusClass =
    theme.buttonRadius === "none"
      ? "rounded-none"
      : theme.buttonRadius === "md"
      ? "rounded-lg"
      : theme.buttonRadius === "full"
      ? "rounded-full"
      : "rounded-xl";

  const isLinkActive = (href: string) => {
    const resolved = resolveSiteHref(tenant.slug, href);
    if (resolved === `/academy/${tenant.slug}`) {
      return pathname === resolved || pathname === `${resolved}/`;
    }
    return pathname === resolved || pathname.startsWith(`${resolved}/`);
  };

  return (
    <div
      className={cn(
        "min-h-screen flex flex-col transition-colors",
        FONT_CLASS_MAP[theme.fontPairing || "modern"],
        isDarkSurface
          ? "bg-[#080c16] text-slate-100"
          : isWarmSurface
          ? "bg-[#fbf9f5] text-stone-900"
          : "bg-white text-slate-900"
      )}
      style={
        {
          "--primary-color": brandColor,
          "--site-primary": brandColor,
          "--site-secondary": theme.secondaryColor,
          "--site-accent": theme.accentColor,
        } as React.CSSProperties
      }
    >
      {/* Optional Announcement Bar (great for Institutional / Cohort templates) */}
      {header.showAnnouncement && header.announcementText && (
        <div
          className="w-full py-2 px-4 text-center text-xs font-semibold text-white"
          style={{ backgroundColor: brandColor }}
        >
          {header.announcementText}
        </div>
      )}

      {/* Header */}
      <header
        className={cn(
          "sticky top-0 z-50 w-full transition-all",
          header.style === "floating" && "px-4 pt-3",
          header.style !== "floating" &&
            (isDarkSurface
              ? "bg-[#080c16]/90 backdrop-blur-md border-b border-white/10"
              : isWarmSurface
              ? "bg-[#fbf9f5]/95 backdrop-blur-md border-b border-stone-200/80"
              : "bg-white/95 backdrop-blur-md border-b border-slate-200/80")
        )}
      >
        <div
          className={cn(
            "max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4",
            header.style === "floating"
              ? cn(
                  "h-15 rounded-2xl border shadow-sm backdrop-blur-md",
                  isDarkSurface
                    ? "bg-[#101828]/90 border-white/10"
                    : "bg-white/95 border-slate-200/80"
                )
              : "h-16"
          )}
        >
          {/* Brand Logo */}
          <Link
            href={`/academy/${tenant.slug}`}
            className="flex items-center gap-2.5 shrink-0 group"
          >
            {logoSrc ? (
              <img
                src={logoSrc}
                alt={tenant.name}
                className="h-8 w-auto max-w-[140px] object-contain"
              />
            ) : (
              <div
                className={cn(
                  "h-9 w-9 flex items-center justify-center text-white shadow-xs",
                  radiusClass
                )}
                style={{ backgroundColor: brandColor }}
              >
                <GraduationCap className="h-5 w-5" />
              </div>
            )}
            <span
              className={cn(
                "text-[15px] font-extrabold tracking-tight",
                isDarkSurface ? "text-white" : "text-slate-900"
              )}
            >
              {tenant.name}
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <nav
            aria-label="Primary site navigation"
            className={cn(
              "hidden md:flex items-center gap-1",
              header.style === "centered" && "mx-auto"
            )}
          >
            {(header.links || []).map((link) => {
              const resolvedHref = resolveSiteHref(tenant.slug, link.href);
              const active = isLinkActive(link.href);
              return (
                <Link
                  key={link.id || `${link.label}-${link.href}`}
                  href={resolvedHref}
                  target={link.openInNewTab ? "_blank" : undefined}
                  rel={link.openInNewTab ? "noopener noreferrer" : undefined}
                  className={cn(
                    "px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors",
                    active
                      ? isDarkSurface
                        ? "bg-white/10 text-white"
                        : "bg-slate-100 text-slate-950"
                      : isDarkSurface
                      ? "text-slate-300 hover:text-white hover:bg-white/[0.06]"
                      : "text-slate-600 hover:text-slate-950 hover:bg-slate-100/70"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Desktop Right Actions */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            {userId ? (
              <>
                {isStaff && (
                  <Link
                    href={`/academy/${tenant.slug}/admin`}
                    className={cn(
                      "h-9 px-3 text-xs font-bold inline-flex items-center gap-1.5 border transition-colors",
                      radiusClass,
                      isDarkSurface
                        ? "border-white/15 text-slate-200 hover:bg-white/10"
                        : "border-slate-200 text-slate-700 hover:bg-slate-50"
                    )}
                  >
                    <Settings className="h-3.5 w-3.5" />
                    {isAdmin ? "Admin" : "Teacher"}
                  </Link>
                )}

                {isMember ? (
                  <Link
                    href={`/academy/${tenant.slug}/dashboard`}
                    className={cn(
                      "h-9 px-4 text-xs font-bold text-white inline-flex items-center gap-1.5 shadow-xs hover:opacity-95 transition-opacity",
                      radiusClass
                    )}
                    style={{ backgroundColor: brandColor }}
                  >
                    <LayoutDashboard className="h-3.5 w-3.5" />
                    Dashboard
                  </Link>
                ) : (
                  <form action={joinTenantBySlug}>
                    <input type="hidden" name="tenantSlug" value={tenant.slug} />
                    <input type="hidden" name="role" value="student" />
                    <button
                      type="submit"
                      className={cn(
                        "h-9 px-4 text-xs font-bold text-white inline-flex items-center gap-1.5 shadow-xs hover:opacity-95 transition-opacity cursor-pointer",
                        radiusClass
                      )}
                      style={{ backgroundColor: brandColor }}
                    >
                      Join Academy
                    </button>
                  </form>
                )}

                <TenantAcademySwitcher currentSlug={tenant.slug} isDark={isDarkSurface} />
                <TenantUserButton tenantSlug={tenant.slug} />
              </>
            ) : (
              <>
                <Link
                  href={signInUrl}
                  className={cn(
                    "px-3.5 py-2 text-xs font-bold transition-colors",
                    radiusClass,
                    isDarkSurface
                      ? "text-slate-300 hover:text-white hover:bg-white/10"
                      : "text-slate-600 hover:text-slate-950 hover:bg-slate-100"
                  )}
                >
                  Sign In
                </Link>
                <Link
                  href={header.ctaHref ? resolveSiteHref(tenant.slug, header.ctaHref) : signUpUrl}
                  className={cn(
                    "h-9 px-4 text-xs font-bold text-white inline-flex items-center gap-1.5 shadow-xs hover:opacity-95 transition-opacity",
                    radiusClass
                  )}
                  style={{ backgroundColor: brandColor }}
                >
                  {header.ctaLabel || "Get Started"}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className={cn(
              "md:hidden h-10 w-10 rounded-xl flex items-center justify-center transition-colors",
              isDarkSurface
                ? "bg-white/10 text-white hover:bg-white/15"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            )}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div
            className={cn(
              "md:hidden border-t px-4 py-4 space-y-2",
              isDarkSurface
                ? "bg-[#0c1220] border-white/10"
                : "bg-white border-slate-200 shadow-lg"
            )}
          >
            {(header.links || []).map((link) => (
              <Link
                key={link.id || `${link.label}-${link.href}`}
                href={resolveSiteHref(tenant.slug, link.href)}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "block px-3.5 py-2.5 rounded-xl text-sm font-semibold",
                  isDarkSurface
                    ? "text-slate-200 hover:bg-white/10"
                    : "text-slate-700 hover:bg-slate-100"
                )}
              >
                {link.label}
              </Link>
            ))}

            <div className={cn("pt-3 mt-2 border-t flex flex-col gap-2", isDarkSurface ? "border-white/10" : "border-slate-100")}>
              {userId ? (
                <>
                  {isStaff && (
                    <Link
                      href={`/academy/${tenant.slug}/admin`}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "h-11 rounded-xl border text-xs font-bold flex items-center justify-center gap-2",
                        isDarkSurface ? "border-white/15 text-white" : "border-slate-200 text-slate-800"
                      )}
                    >
                      <Settings className="h-4 w-4" /> {isAdmin ? "Admin Hub" : "Teacher Hub"}
                    </Link>
                  )}
                  <Link
                    href={`/academy/${tenant.slug}/dashboard`}
                    onClick={() => setMobileOpen(false)}
                    className="h-11 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-2"
                    style={{ backgroundColor: brandColor }}
                  >
                    <LayoutDashboard className="h-4 w-4" /> Student Dashboard
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href={signInUrl}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "h-11 rounded-xl border text-xs font-bold flex items-center justify-center",
                      isDarkSurface ? "border-white/15 text-white" : "border-slate-200 text-slate-800"
                    )}
                  >
                    Sign In
                  </Link>
                  <Link
                    href={signUpUrl}
                    onClick={() => setMobileOpen(false)}
                    className="h-11 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5"
                    style={{ backgroundColor: brandColor }}
                  >
                    Get Started <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer
        className={cn(
          "border-t",
          footer.style === "dark" || isDarkSurface
            ? "bg-[#060a14] border-white/10 text-slate-300"
            : isWarmSurface
            ? "bg-[#f5f1e8] border-stone-200 text-stone-700"
            : "bg-slate-50 border-slate-200/80 text-slate-600"
        )}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
          {footer.style === "minimal" ? (
            <div className="flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
              <div className="space-y-1.5">
                <div className={cn("font-extrabold text-base", footer.style === "minimal" && !isDarkSurface ? "text-slate-900" : "text-white")}>
                  {tenant.name}
                </div>
                {footer.tagline && <p className="text-xs max-w-md opacity-80">{footer.tagline}</p>}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-5 text-xs font-semibold">
                {(header.links || []).map((link) => (
                  <Link
                    key={link.id || link.label}
                    href={resolveSiteHref(tenant.slug, link.href)}
                    className="hover:underline"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
              <div className="md:col-span-5 space-y-4">
                <Link href={`/academy/${tenant.slug}`} className="inline-flex items-center gap-2.5">
                  {logoSrc ? (
                    <img src={logoSrc} alt={tenant.name} className="h-8 w-auto object-contain" />
                  ) : (
                    <div
                      className={cn("h-9 w-9 flex items-center justify-center text-white", radiusClass)}
                      style={{ backgroundColor: brandColor }}
                    >
                      <GraduationCap className="h-5 w-5" />
                    </div>
                  )}
                  <span
                    className={cn(
                      "text-base font-extrabold tracking-tight",
                      footer.style === "dark" || isDarkSurface ? "text-white" : "text-slate-900"
                    )}
                  >
                    {tenant.name}
                  </span>
                </Link>
                {footer.tagline && (
                  <p className="text-sm leading-relaxed max-w-sm opacity-80">{footer.tagline}</p>
                )}

                <div className="space-y-1.5 pt-2 text-xs opacity-80">
                  {contact.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="h-3.5 w-3.5 shrink-0" />
                      <span>{contact.email}</span>
                    </div>
                  )}
                  {contact.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 shrink-0" />
                      <span>{contact.phone}</span>
                    </div>
                  )}
                  {contact.address && (
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span>{contact.address}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
                {(footer.columns || []).map((col, idx) => (
                  <div key={idx} className="space-y-3">
                    <h4
                      className={cn(
                        "text-xs font-extrabold uppercase tracking-wider",
                        footer.style === "dark" || isDarkSurface ? "text-white" : "text-slate-900"
                      )}
                    >
                      {col.title}
                    </h4>
                    <ul className="space-y-2 text-sm">
                      {(col.links || []).map((lnk, lIdx) => (
                        <li key={lIdx}>
                          <Link
                            href={resolveSiteHref(tenant.slug, lnk.href)}
                            className="opacity-80 hover:opacity-100 transition-opacity"
                          >
                            {lnk.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}

                {Object.values(footer.socials || {}).some(Boolean) && (
                  <div className="space-y-3">
                    <h4
                      className={cn(
                        "text-xs font-extrabold uppercase tracking-wider",
                        footer.style === "dark" || isDarkSurface ? "text-white" : "text-slate-900"
                      )}
                    >
                      Connect
                    </h4>
                    <ul className="space-y-2 text-sm">
                      {Object.entries(footer.socials || {})
                        .filter(([, url]) => Boolean(url))
                        .map(([network, url]) => (
                          <li key={network}>
                            <a
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 capitalize opacity-80 hover:opacity-100"
                            >
                              <Globe className="h-3.5 w-3.5" />
                              {network}
                            </a>
                          </li>
                        ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          <div
            className={cn(
              "mt-12 pt-6 border-t flex flex-col sm:flex-row items-center justify-between gap-3 text-xs opacity-70",
              footer.style === "dark" || isDarkSurface ? "border-white/10" : "border-slate-200/80"
            )}
          >
            <span>{footer.copyright || `© ${new Date().getFullYear()} ${tenant.name}`}</span>
            <span>Powered by CS Learn</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
