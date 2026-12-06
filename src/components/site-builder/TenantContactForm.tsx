"use client";

import { useState, useTransition } from "react";
import { Mail, Phone, MapPin, Clock, Send, CheckCircle2, MessageCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { SiteContactInfo } from "@/lib/site-builder/types";
import { DEFAULT_PRIMARY_COLOR } from "@/lib/brand";
import { submitTenantContactForm } from "@/actions/site-builder";

interface TenantContactFormProps {
  tenantSlug: string;
  tenantName: string;
  heading?: string;
  subheading?: string;
  submitLabel?: string;
  showContactSidebar?: boolean;
  contactInfo?: SiteContactInfo;
  brandColor?: string;
  surfaceMode?: "light" | "dark" | "warm";
  isEditorPreview?: boolean;
}

export function TenantContactForm({
  tenantSlug,
  tenantName,
  heading = "Get in Touch",
  subheading = "Have a question about our courses, admissions, or corporate training? Send us a message and our team will respond shortly.",
  submitLabel = "Send Message",
  showContactSidebar = true,
  contactInfo,
  brandColor = DEFAULT_PRIMARY_COLOR,
  surfaceMode = "light",
  isEditorPreview = false,
}: TenantContactFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [pending, startTransition] = useTransition();

  const isDark = surfaceMode === "dark";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isEditorPreview) {
      toast.info("Contact form submissions are disabled inside the visual editor preview.");
      return;
    }
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error("Please fill in your name, email, and message.");
      return;
    }

    startTransition(async () => {
      try {
        const res = await submitTenantContactForm({
          tenantSlug,
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          subject: subject.trim() || undefined,
          message: message.trim(),
        });
        if (!res.ok) {
          toast.error(res.error || "Could not send message.");
          return;
        }
        setSubmitted(true);
        setName("");
        setEmail("");
        setPhone("");
        setSubject("");
        setMessage("");
        toast.success(`Message sent to ${tenantName}!`);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to send message.");
      }
    });
  };

  return (
    <div
      className={cn(
        "grid gap-8 lg:gap-12",
        showContactSidebar ? "lg:grid-cols-12" : "max-w-2xl mx-auto"
      )}
    >
      {showContactSidebar && (
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-3">
            <h2 className={cn("text-2xl sm:text-3xl font-extrabold tracking-tight", isDark ? "text-white" : "text-slate-900")}>
              {heading}
            </h2>
            <p className={cn("text-sm sm:text-base leading-relaxed", isDark ? "text-slate-400" : "text-slate-600")}>
              {subheading}
            </p>
          </div>

          <div className="space-y-3 pt-2">
            {contactInfo?.email && (
              <a
                href={`mailto:${contactInfo.email}`}
                className={cn(
                  "flex items-start gap-3.5 p-4 rounded-2xl border transition-colors",
                  isDark
                    ? "bg-white/[0.04] border-white/10 hover:bg-white/[0.07]"
                    : "bg-white border-slate-200/80 hover:border-slate-300"
                )}
              >
                <div
                  className="h-10 w-10 rounded-xl flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: brandColor }}
                >
                  <Mail className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className={cn("text-xs font-bold uppercase tracking-wider", isDark ? "text-slate-400" : "text-slate-500")}>
                    Email
                  </div>
                  <div className={cn("text-sm font-semibold truncate", isDark ? "text-white" : "text-slate-900")}>
                    {contactInfo.email}
                  </div>
                </div>
              </a>
            )}

            {contactInfo?.phone && (
              <a
                href={`tel:${contactInfo.phone}`}
                className={cn(
                  "flex items-start gap-3.5 p-4 rounded-2xl border transition-colors",
                  isDark
                    ? "bg-white/[0.04] border-white/10 hover:bg-white/[0.07]"
                    : "bg-white border-slate-200/80 hover:border-slate-300"
                )}
              >
                <div
                  className="h-10 w-10 rounded-xl flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: brandColor }}
                >
                  <Phone className="h-4 w-4" />
                </div>
                <div>
                  <div className={cn("text-xs font-bold uppercase tracking-wider", isDark ? "text-slate-400" : "text-slate-500")}>
                    Phone
                  </div>
                  <div className={cn("text-sm font-semibold", isDark ? "text-white" : "text-slate-900")}>
                    {contactInfo.phone}
                  </div>
                </div>
              </a>
            )}

            {contactInfo?.whatsapp && (
              <a
                href={`https://wa.me/${contactInfo.whatsapp.replace(/[^0-9]/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  "flex items-start gap-3.5 p-4 rounded-2xl border transition-colors",
                  isDark
                    ? "bg-white/[0.04] border-white/10 hover:bg-white/[0.07]"
                    : "bg-white border-slate-200/80 hover:border-slate-300"
                )}
              >
                <div className="h-10 w-10 rounded-xl flex items-center justify-center bg-emerald-600 text-white shrink-0">
                  <MessageCircle className="h-4 w-4" />
                </div>
                <div>
                  <div className={cn("text-xs font-bold uppercase tracking-wider", isDark ? "text-slate-400" : "text-slate-500")}>
                    WhatsApp
                  </div>
                  <div className={cn("text-sm font-semibold", isDark ? "text-white" : "text-slate-900")}>
                    {contactInfo.whatsapp}
                  </div>
                </div>
              </a>
            )}

            {contactInfo?.address && (
              <div
                className={cn(
                  "flex items-start gap-3.5 p-4 rounded-2xl border",
                  isDark ? "bg-white/[0.04] border-white/10" : "bg-white border-slate-200/80"
                )}
              >
                <div
                  className="h-10 w-10 rounded-xl flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: brandColor }}
                >
                  <MapPin className="h-4 w-4" />
                </div>
                <div>
                  <div className={cn("text-xs font-bold uppercase tracking-wider", isDark ? "text-slate-400" : "text-slate-500")}>
                    Location
                  </div>
                  <div className={cn("text-sm font-semibold", isDark ? "text-white" : "text-slate-900")}>
                    {contactInfo.address}
                  </div>
                </div>
              </div>
            )}

            {contactInfo?.hours && (
              <div
                className={cn(
                  "flex items-start gap-3.5 p-4 rounded-2xl border",
                  isDark ? "bg-white/[0.04] border-white/10" : "bg-white border-slate-200/80"
                )}
              >
                <div
                  className="h-10 w-10 rounded-xl flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: brandColor }}
                >
                  <Clock className="h-4 w-4" />
                </div>
                <div>
                  <div className={cn("text-xs font-bold uppercase tracking-wider", isDark ? "text-slate-400" : "text-slate-500")}>
                    Office Hours
                  </div>
                  <div className={cn("text-sm font-semibold", isDark ? "text-white" : "text-slate-900")}>
                    {contactInfo.hours}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div
        className={cn(
          showContactSidebar ? "lg:col-span-7" : "w-full",
          "rounded-3xl border p-6 sm:p-8",
          isDark
            ? "bg-white/[0.04] border-white/10"
            : surfaceMode === "warm"
            ? "bg-white border-amber-900/10 shadow-sm"
            : "bg-white border-slate-200/80 shadow-sm"
        )}
      >
        {!showContactSidebar && (
          <div className="mb-6 space-y-2">
            <h2 className={cn("text-2xl font-extrabold tracking-tight", isDark ? "text-white" : "text-slate-900")}>
              {heading}
            </h2>
            <p className={cn("text-sm", isDark ? "text-slate-400" : "text-slate-600")}>{subheading}</p>
          </div>
        )}

        {submitted ? (
          <div className="py-10 text-center space-y-4">
            <div className="h-14 w-14 rounded-2xl bg-emerald-500/15 text-emerald-500 mx-auto flex items-center justify-center">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h3 className={cn("text-xl font-bold", isDark ? "text-white" : "text-slate-900")}>
              Thank you for reaching out!
            </h3>
            <p className={cn("text-sm max-w-md mx-auto", isDark ? "text-slate-400" : "text-slate-600")}>
              Your message has been delivered to the {tenantName} team. We will get back to you as soon as possible.
            </p>
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="px-5 py-2.5 rounded-xl text-xs font-bold text-white cursor-pointer"
              style={{ backgroundColor: brandColor }}
            >
              Send Another Message
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className={cn("text-xs font-bold", isDark ? "text-slate-300" : "text-slate-700")}>
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className={cn(
                    "w-full h-11 px-3.5 rounded-xl border text-base sm:text-sm outline-none transition-colors",
                    isDark
                      ? "bg-white/[0.06] border-white/15 text-white placeholder:text-slate-500 focus:border-white/35"
                      : "bg-slate-50/70 border-slate-200 text-slate-900 focus:bg-white focus:border-slate-400"
                  )}
                />
              </div>
              <div className="space-y-1.5">
                <label className={cn("text-xs font-bold", isDark ? "text-slate-300" : "text-slate-700")}>
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={cn(
                    "w-full h-11 px-3.5 rounded-xl border text-base sm:text-sm outline-none transition-colors",
                    isDark
                      ? "bg-white/[0.06] border-white/15 text-white placeholder:text-slate-500 focus:border-white/35"
                      : "bg-slate-50/70 border-slate-200 text-slate-900 focus:bg-white focus:border-slate-400"
                  )}
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className={cn("text-xs font-bold", isDark ? "text-slate-300" : "text-slate-700")}>
                  Phone / WhatsApp (Optional)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+260 ..."
                  className={cn(
                    "w-full h-11 px-3.5 rounded-xl border text-base sm:text-sm outline-none transition-colors",
                    isDark
                      ? "bg-white/[0.06] border-white/15 text-white placeholder:text-slate-500 focus:border-white/35"
                      : "bg-slate-50/70 border-slate-200 text-slate-900 focus:bg-white focus:border-slate-400"
                  )}
                />
              </div>
              <div className="space-y-1.5">
                <label className={cn("text-xs font-bold", isDark ? "text-slate-300" : "text-slate-700")}>
                  Subject
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Course inquiry, admissions, etc."
                  className={cn(
                    "w-full h-11 px-3.5 rounded-xl border text-base sm:text-sm outline-none transition-colors",
                    isDark
                      ? "bg-white/[0.06] border-white/15 text-white placeholder:text-slate-500 focus:border-white/35"
                      : "bg-slate-50/70 border-slate-200 text-slate-900 focus:bg-white focus:border-slate-400"
                  )}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className={cn("text-xs font-bold", isDark ? "text-slate-300" : "text-slate-700")}>
                Message *
              </label>
              <textarea
                required
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us how we can help..."
                className={cn(
                  "w-full p-3.5 rounded-xl border text-base sm:text-sm outline-none resize-none transition-colors",
                  isDark
                    ? "bg-white/[0.06] border-white/15 text-white placeholder:text-slate-500 focus:border-white/35"
                    : "bg-slate-50/70 border-slate-200 text-slate-900 focus:bg-white focus:border-slate-400"
                )}
              />
            </div>

            <button
              type="submit"
              disabled={pending}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-12 px-7 rounded-xl text-sm font-bold text-white shadow-sm hover:opacity-95 transition-opacity disabled:opacity-60 cursor-pointer"
              style={{ backgroundColor: brandColor }}
            >
              {pending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Sending...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" /> {submitLabel}
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
