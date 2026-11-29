"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import {
  Home,
  CalendarDays,
  FileCheck2,
  FolderOpen,
  MessageSquare,
  Video,
  BookOpen,
  Megaphone,
  TrendingUp,
  Sparkles,
  LayoutGrid,
  Menu,
  ArrowLeft,
  Shield,
} from "lucide-react";
import { NotificationBell } from "@/components/shared/notification-bell";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { academyPath, classesAdminPath, classroomPath } from "@/lib/routes";
import type { SafeCompanyInfo } from "@/lib/tenants/context";
import { cn } from "@/lib/utils";

type NavItem = {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  matchExact?: boolean;
};

function CohortGroupSelect({
  cohorts,
}: {
  cohorts: { id: string; name: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeGroup = searchParams.get("group") || "all";

  if (cohorts.length === 0) return null;

  const handleChange = (nextGroup: string) => {
    const nextParams = new URLSearchParams(searchParams.toString());
    if (nextGroup === "all") {
      nextParams.delete("group");
    } else {
      nextParams.set("group", nextGroup);
    }
    const qs = nextParams.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  return (
    <select
      aria-label="Select class cohort"
      value={activeGroup}
      onChange={(e) => handleChange(e.target.value)}
      className="h-8 max-w-[160px] rounded-lg border border-line bg-canvas px-2.5 text-xs font-medium text-ink focus:outline-none focus:ring-2 focus:ring-brand/20"
    >
      <option value="all">All my classes</option>
      {cohorts.map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}
        </option>
      ))}
    </select>
  );
}

function StudentNavInner({
  company,
  basePath,
  isTeacher,
  cohorts,
}: {
  company: SafeCompanyInfo;
  basePath: string;
  isTeacher: boolean;
  cohorts: { id: string; name: string }[];
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [moreOpen, setMoreOpen] = useState(false);

  const activeGroup = searchParams.get("group");
  const withGroup = (href: string) => {
    if (!activeGroup || activeGroup === "all") return href;
    const sep = href.includes("?") ? "&" : "?";
    return `${href}${sep}group=${encodeURIComponent(activeGroup)}`;
  };

  const primaryNav: NavItem[] = [
    { label: "Home", href: classroomPath(company.slug, "", basePath), icon: Home, matchExact: true },
    { label: "Schedule", href: classroomPath(company.slug, "/schedule", basePath), icon: CalendarDays },
    { label: "Assignments", href: classroomPath(company.slug, "/assignments", basePath), icon: FileCheck2 },
    { label: "Materials", href: classroomPath(company.slug, "/materials", basePath), icon: FolderOpen },
    { label: "Community", href: classroomPath(company.slug, "/community", basePath), icon: MessageSquare },
    { label: "Live Room", href: classroomPath(company.slug, "/live", basePath), icon: Video },
  ];

  const secondaryNav: NavItem[] = [
    { label: "Learning", href: classroomPath(company.slug, "/learning", basePath), icon: BookOpen },
    { label: "Notices", href: classroomPath(company.slug, "/notices", basePath), icon: Megaphone },
    { label: "Progress", href: classroomPath(company.slug, "/progress", basePath), icon: TrendingUp },
    { label: "AI Teacher", href: academyPath(company.slug, "/practice", basePath), icon: Sparkles },
  ];

  const isRouteActive = (item: NavItem) => {
    const baseHref = item.href.split("?")[0];
    if (item.matchExact) {
      return pathname === baseHref || pathname === `${baseHref}/`;
    }
    return pathname === baseHref || pathname.startsWith(`${baseHref}/`);
  };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur supports-backdrop-filter:bg-white/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          {/* Left: Academy Identity + Cohort Switcher */}
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href={classroomPath(company.slug, "", basePath)}
              className="flex items-center gap-2.5 min-w-0"
            >
              {company.logo_url ? (
                <img
                  src={company.logo_url}
                  alt={company.name}
                  className="h-9 w-9 rounded-lg object-cover border border-line shrink-0"
                />
              ) : (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand text-white text-sm font-bold">
                  {company.name.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 hidden sm:block">
                <p className="text-sm font-bold text-ink truncate leading-tight">
                  {company.name}
                </p>
                <p className="text-[11px] font-medium text-muted leading-tight">
                  Classroom
                </p>
              </div>
            </Link>

            <Suspense fallback={null}>
              <CohortGroupSelect cohorts={cohorts} />
            </Suspense>
          </div>

          {/* Center Desktop Links */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Classroom navigation">
            {primaryNav.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(item);
              return (
                <Link
                  key={item.label}
                  href={withGroup(item.href)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors",
                    active
                      ? "bg-brand-soft text-brand-text"
                      : "text-muted hover:bg-slate-100 hover:text-ink"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Utilities */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href={classroomPath(company.slug, "/notices", basePath)}
              className={cn(
                "hidden xl:inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
                pathname.includes("/notices")
                  ? "bg-brand-soft text-brand-text"
                  : "text-muted hover:text-ink"
              )}
            >
              <Megaphone className="h-3.5 w-3.5" />
              Notices
            </Link>

            <Link
              href={classroomPath(company.slug, "/learning", basePath)}
              className={cn(
                "hidden xl:inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
                pathname.includes("/learning")
                  ? "bg-brand-soft text-brand-text"
                  : "text-muted hover:text-ink"
              )}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Learning
            </Link>

            <Link
              href={classroomPath(company.slug, "/progress", basePath)}
              className={cn(
                "hidden xl:inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
                pathname.includes("/progress")
                  ? "bg-brand-soft text-brand-text"
                  : "text-muted hover:text-ink"
              )}
            >
              <TrendingUp className="h-3.5 w-3.5" />
              Progress
            </Link>

            {isTeacher && (
              <Link
                href={classesAdminPath(company.slug, "", basePath)}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-brand transition-colors"
              >
                <Shield className="h-3.5 w-3.5 text-brand-text" />
                <span>Staff Console</span>
              </Link>
            )}

            <NotificationBell />
            <UserButton />

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setMoreOpen(true)}
              className="hidden lg:inline-flex xl:hidden h-8 w-8 rounded-lg text-muted"
              aria-label="More classroom sections"
            >
              <Menu className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* Single Mobile Bottom Navigation (< lg) */}
      <nav
        aria-label="Mobile classroom navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 border-t border-line bg-white/95 backdrop-blur grid grid-cols-5 px-1"
      >
        {[
          { label: "Home", href: classroomPath(company.slug, "", basePath), icon: Home, matchExact: true },
          { label: "Schedule", href: classroomPath(company.slug, "/schedule", basePath), icon: CalendarDays },
          { label: "Live", href: classroomPath(company.slug, "/live", basePath), icon: Video },
          { label: "Tasks", href: classroomPath(company.slug, "/assignments", basePath), icon: FileCheck2 },
        ].map((item) => {
          const Icon = item.icon;
          const active = isRouteActive(item);
          return (
            <Link
              key={item.label}
              href={withGroup(item.href)}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors",
                active ? "text-brand-text font-semibold" : "text-muted"
              )}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-muted"
        >
          <LayoutGrid className="h-5 w-5" />
          <span>More</span>
        </button>
      </nav>

      {/* Overflow Sheet (Mobile "More" & Tablet Overflow) */}
      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="right" className="w-[300px] sm:w-[340px] p-0 flex flex-col">
          <SheetHeader className="px-5 py-4 border-b border-line text-left">
            <SheetTitle className="text-base font-bold text-ink">
              {company.name} Classroom
            </SheetTitle>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto p-4 space-y-6">
            {cohorts.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Class Cohort
                </p>
                <Suspense fallback={null}>
                  <CohortGroupSelect cohorts={cohorts} />
                </Suspense>
              </div>
            )}

            <div className="space-y-1">
              <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted">
                All Sections
              </p>
              {[...primaryNav, ...secondaryNav].map((item) => {
                const Icon = item.icon;
                const active = isRouteActive(item);
                return (
                  <Link
                    key={item.label}
                    href={withGroup(item.href)}
                    onClick={() => setMoreOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-brand-soft text-brand-text font-semibold"
                        : "text-ink hover:bg-slate-50"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>

            <div className="border-t border-line pt-4 space-y-1.5">
              {isTeacher && (
                <Link
                  href={classesAdminPath(company.slug, "", basePath)}
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-brand-text bg-brand-soft/60"
                >
                  <Shield className="h-4 w-4" />
                  <span>Staff Classes Console</span>
                </Link>
              )}
              <Link
                href="/dashboard"
                onClick={() => setMoreOpen(false)}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted hover:bg-slate-50 hover:text-ink"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>All Academies</span>
              </Link>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

export function StudentClassroomShell({
  company,
  basePath,
  isTeacher,
  cohorts,
  children,
}: {
  company: SafeCompanyInfo;
  basePath: string;
  isTeacher: boolean;
  cohorts: { id: string; name: string }[];
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-[100dvh] bg-canvas text-ink flex flex-col">
      <Suspense fallback={<div className="h-16 border-b border-line bg-white" />}>
        <StudentNavInner
          company={company}
          basePath={basePath}
          isTeacher={isTeacher}
          cohorts={cohorts}
        />
      </Suspense>
      <main className="flex-1 pb-24 lg:pb-12">{children}</main>
    </div>
  );
}
