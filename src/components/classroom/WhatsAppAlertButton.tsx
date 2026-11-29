"use client";

import { useState } from "react";
import { MessageCircle, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { classroomPath } from "@/lib/routes";
import { ISO_WEEKDAYS_SHORT } from "@/lib/time/weekdays";

export function WhatsAppAlertButton({
  companyName,
  companySlug,
  schedules,
}: {
  companyName: string;
  companySlug: string;
  schedules: any[];
}) {
  const [copied, setCopied] = useState(false);

  const handleCopyWhatsApp = () => {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://learn.creativesites.site";
    const liveUrl = `${origin}${classroomPath(companySlug, "/live")}`;

    const upcomingLines = (schedules || [])
      .slice(0, 4)
      .map((s) => {
        const day = s.day_of_week ? ISO_WEEKDAYS_SHORT[s.day_of_week - 1] || "Upcoming" : "Upcoming";
        const time = s.start_time_only ? s.start_time_only.slice(0, 5) : "TBA";
        return `• *${s.title}* — ${day} at ${time} CAT`;
      });

    const message = [
      `*${companyName} — Live Class Reminder*`,
      "",
      ...(upcomingLines.length > 0
        ? upcomingLines
        : ["• Your live class session is coming up soon."]),
      "",
      `Join directly in your classroom: ${liveUrl}`,
      "Tip: Turn on *Data Saver* in the pre-call check if you are on mobile bundles.",
    ].join("\n");

    navigator.clipboard.writeText(message).then(() => {
      setCopied(true);
      toast.success("WhatsApp cohort reminder copied — paste in your class group!");
      setTimeout(() => setCopied(false), 2500);
    });
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleCopyWhatsApp}
      className="rounded-xl border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100 text-xs font-semibold gap-1.5"
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <MessageCircle className="h-3.5 w-3.5" />}
      <span>{copied ? "Copied WhatsApp Alert" : "Copy WhatsApp Class Alert"}</span>
    </Button>
  );
}
