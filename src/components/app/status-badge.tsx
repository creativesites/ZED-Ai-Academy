import { cn } from "@/lib/utils";

type StatusVariant =
  | "live"
  | "confirmed"
  | "pending"
  | "graded"
  | "submitted"
  | "resubmit_requested"
  | "overdue"
  | "published"
  | "draft"
  | "present"
  | "late"
  | "absent"
  | "unmarked";

const STATUS_MAP: Record<StatusVariant, { label: string; classes: string; dot?: boolean }> = {
  live: {
    label: "Live now",
    classes: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: true,
  },
  confirmed: {
    label: "Confirmed",
    classes: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  pending: {
    label: "Pending",
    classes: "bg-amber-50 text-amber-800 border-amber-200",
  },
  graded: {
    label: "Graded",
    classes: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  submitted: {
    label: "Submitted",
    classes: "bg-sky-50 text-sky-700 border-sky-200",
  },
  resubmit_requested: {
    label: "Resubmit requested",
    classes: "bg-amber-50 text-amber-800 border-amber-200",
  },
  overdue: {
    label: "Overdue",
    classes: "bg-red-50 text-red-700 border-red-200",
  },
  published: {
    label: "Published",
    classes: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  draft: {
    label: "Draft",
    classes: "bg-slate-100 text-slate-600 border-slate-200",
  },
  present: {
    label: "Present",
    classes: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  late: {
    label: "Late",
    classes: "bg-amber-50 text-amber-800 border-amber-200",
  },
  absent: {
    label: "Absent",
    classes: "bg-red-50 text-red-700 border-red-200",
  },
  unmarked: {
    label: "Unmarked",
    classes: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

export function StatusBadge({
  status,
  labelOverride,
  className,
}: {
  status: StatusVariant | string;
  labelOverride?: string;
  className?: string;
}) {
  const entry =
    STATUS_MAP[(status as StatusVariant)] ?? {
      label: status.replace(/_/g, " "),
      classes: "bg-slate-100 text-slate-700 border-slate-200",
    };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize",
        entry.classes,
        className
      )}
    >
      {entry.dot && (
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
      )}
      {labelOverride || entry.label}
    </span>
  );
}
