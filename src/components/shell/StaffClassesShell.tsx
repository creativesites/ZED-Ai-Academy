"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Users,
  CalendarDays,
  FileCheck2,
  FolderOpen,
  Megaphone,
  GraduationCap,
  ClipboardCheck,
  Video,
  Eye,
} from "lucide-react";
import { classesAdminPath, classroomPath } from "@/lib/routes";
import { cn } from "@/lib/utils";

export function StaffClassesShell({
  slug,
  companyName,
  children,
}: {
  slug: string;
  companyName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const navItems = [
    { label: "Cohorts", href: classesAdminPath(slug), icon: Users, exact: true },
    { label: "Schedule", href: classesAdminPath(slug, "/schedule"), icon: CalendarDays },
    { label: "Assignments", href: classesAdminPath(slug, "/assignments"), icon: FileCheck2 },
    { label: "Materials", href: classesAdminPath(slug, "/materials"), icon: FolderOpen },
    { label: "Notices", href: classesAdminPath(slug, "/notices"), icon: Megaphone },
    { label: "Gradebook", href: classesAdminPath(slug, "/gradebook"), icon: GraduationCap },
    { label: "Attendance", href: classesAdminPath(slug, "/attendance"), icon: ClipboardCheck },
  ];

  return (
    <div className="min-h-screen bg-canvas">
      {/* Staff Classes Sub-Header */}
      <div className="border-b border-line bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 pb-0 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold text-brand-text">{companyName}</p>
              <h1 className="text-xl sm:text-2xl font-bold text-ink tracking-tight">
                Classes &amp; Cohorts Console
              </h1>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Link
                href={classroomPath(slug)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-2 text-xs font-semibold text-ink hover:bg-slate-50 transition-colors"
              >
                <Eye className="h-3.5 w-3.5 text-muted" />
                Student Classroom
              </Link>
              <Link
                href={classroomPath(slug, "/live")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-hover transition-colors"
              >
                <Video className="h-3.5 w-3.5" />
                Launch Live Class
              </Link>
            </div>
          </div>

          {/* Horizontal Tab Links */}
          <nav
            aria-label="Classes management navigation"
            className="-mb-px flex items-center gap-1 overflow-x-auto no-scrollbar"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = item.exact
                ? pathname === item.href || pathname === `${item.href}/`
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3.5 py-3 text-xs font-semibold transition-colors",
                    active
                      ? "border-brand text-brand-text"
                      : "border-transparent text-muted hover:text-ink hover:border-slate-300"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {children}
      </div>
    </div>
  );
}
