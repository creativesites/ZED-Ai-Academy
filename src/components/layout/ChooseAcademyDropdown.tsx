"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  ChevronDown,
  Compass,
  ExternalLink,
  GraduationCap,
  PlusCircle,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  getUserNavigationContext,
  type UserAcademy,
} from "@/actions/tenants";
import { DEFAULT_PRIMARY_COLOR } from "@/lib/brand";

interface ChooseAcademyDropdownProps {
  className?: string;
  align?: "left" | "right";
  onNavigate?: () => void;
}

function getRoleMeta(role: UserAcademy["role"]) {
  switch (role) {
    case "super_admin":
      return { label: "Super Admin", color: "text-rose-700", icon: ShieldAlert };
    case "company_admin":
      return { label: "Admin", color: "text-amber-700", icon: ShieldCheck };
    case "teacher":
    case "instructor":
      return { label: "Teacher", color: "text-emerald-700", icon: GraduationCap };
    default:
      return { label: "Learner", color: "text-blue-700", icon: UserCheck };
  }
}

export function ChooseAcademyDropdown({
  className,
  align = "right",
  onNavigate,
}: ChooseAcademyDropdownProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [academies, setAcademies] = useState<UserAcademy[]>([]);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    getUserNavigationContext()
      .then((res) => {
        if (!active) return;
        setAcademies(res.academies);
        setIsSuperAdmin(res.isSuperAdmin);
        setLoaded(true);
      })
      .catch(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  return (
    <div ref={ref} className={cn("relative inline-block text-left", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 sm:gap-2 min-h-10 px-2.5 sm:px-3.5 rounded-lg bg-ink hover:bg-brand text-white text-xs font-bold tracking-tight transition-colors shadow-xs cursor-pointer whitespace-nowrap"
      >
        <Building2 className="h-3.5 w-3.5 shrink-0" />
        <span className="sm:hidden">Academies</span>
        <span className="hidden sm:inline">Choose Your Academy</span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 opacity-80 transition-transform",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div
          className={cn(
            "absolute mt-2 w-[min(20rem,calc(100vw-1.5rem))] rounded-xl bg-white border border-slate-200 shadow-2xl z-[9999] overflow-hidden",
            align === "right" ? "right-0" : "left-0"
          )}
        >
          <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Your Academies
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              {!loaded
                ? "Loading your memberships..."
                : academies.length === 0
                ? "You have not joined an academy yet."
                : `${academies.length} ${academies.length === 1 ? "academy" : "academies"} available`}
            </p>
          </div>

          {isSuperAdmin && (
            <div className="p-2 border-b border-slate-100 bg-slate-900">
              <Link
                href="/superadmin"
                onClick={() => {
                  setOpen(false);
                  onNavigate?.();
                }}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-bold text-white hover:bg-white/10 transition-colors"
              >
                <span className="flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-amber-400" />
                  Super Admin Dashboard
                </span>
                <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
              </Link>
            </div>
          )}

          <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
            {loaded && academies.length === 0 && (
              <div className="p-4 text-center space-y-2">
                <p className="text-xs text-slate-500">
                  Browse academies or create your own free academy to start teaching.
                </p>
                <Link
                  href="/courses"
                  onClick={() => {
                    setOpen(false);
                    onNavigate?.();
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-text hover:underline"
                >
                  Browse Public Courses
                </Link>
              </div>
            )}

            {academies.map((item) => {
              const roleMeta = getRoleMeta(item.role);
              const RoleIcon = roleMeta.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onNavigate?.();
                    router.push(item.targetUrl);
                  }}
                  className="w-full px-3.5 py-2.5 text-left hover:bg-slate-50 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="h-8 w-8 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0 overflow-hidden"
                      style={{ backgroundColor: item.primary_color || DEFAULT_PRIMARY_COLOR }}
                    >
                      {item.logo_url ? (
                        <img
                          src={item.logo_url}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        item.name.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {item.name}
                      </p>
                      <p className={cn("text-[11px] font-semibold inline-flex items-center gap-1 mt-0.5", roleMeta.color)}>
                        <RoleIcon className="h-3 w-3 shrink-0" />
                        <span>{roleMeta.label}</span>
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-400 shrink-0">
                    {item.role === "learner" ? "Classroom" : "Admin"}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="p-2 border-t border-slate-100 bg-slate-50/70 space-y-1">
            <Link
              href="/dashboard"
              onClick={() => {
                setOpen(false);
                onNavigate?.();
              }}
              className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-white hover:text-slate-950 transition-colors"
            >
              <span className="flex items-center gap-2">
                <Compass className="h-3.5 w-3.5 text-slate-400" />
                Academies Hub
              </span>
              <ExternalLink className="h-3 w-3 text-slate-400" />
            </Link>
            <Link
              href="/launch-your-academy"
              onClick={() => {
                setOpen(false);
                onNavigate?.();
              }}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold text-brand-text hover:bg-brand-soft transition-colors"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Launch Your Academy (Free)
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
