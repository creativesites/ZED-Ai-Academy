import { SignUp } from "@clerk/nextjs";
import { redirect } from "next/navigation";
import { createServiceClient } from "@/lib/supabase/server";
import { decideSignUp } from "@/lib/auth/sign-up-context";
import { getSiteAsset } from "@/lib/site-assets";
import Link from "next/link";
import { ArrowLeft, Rocket, CheckCircle2, GraduationCap, Users } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";

export const metadata = { title: "Join" };

type SignUpSearchParams = {
  enroll_course?: string;
  role?: string;
  tenant?: string;
  redirect_url?: string;
};

export default async function SignUpPage(props: { searchParams: Promise<SignUpSearchParams> }) {
  const params = await props.searchParams;
  const decision = decideSignUp(params);

  // CS Learn is multi-tenant: learners/teachers must sign up into an academy (LAUNCH_PLAN §4).
  if (decision.kind === "pick-academy") redirect("/academies");

  const bgImage = await getSiteAsset("auth_bg", "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&q=80&auto=format&fit=crop");
  const supabase = createServiceClient();
  let academy: { slug: string; name: string } | null = null;
  let enrollCourse: string | null = params.enroll_course ?? null;

  if (decision.kind === "course") {
    const { data: course } = await supabase
      .from("courses")
      .select("slug, company_id")
      .eq("slug", decision.courseSlug)
      .eq("status", "published")
      .not("company_id", "is", null)
      .limit(1)
      .maybeSingle();
    if (!course?.company_id) redirect("/academies");
    const { data: company } = await supabase
      .from("companies")
      .select("slug, name, status")
      .eq("id", course.company_id)
      .maybeSingle();
    if (!company || company.status !== "active") redirect("/academies");
    academy = { slug: company.slug, name: company.name };
    enrollCourse = course.slug;
  } else if (decision.kind === "academy") {
    const { data: company } = await supabase
      .from("companies")
      .select("slug, name, status")
      .eq("slug", decision.tenant)
      .maybeSingle();
    if (!company || company.status !== "active") redirect("/academies");
    academy = { slug: company.slug, name: company.name };
  }

  const tenant = academy?.slug ?? null;
  const redirectPath = decision.kind === "academy" ? decision.redirectPath : null;
  const normalizedRole =
    decision.kind === "owner" ? "company_admin" : decision.role;

  const redirectParams = new URLSearchParams();
  if (normalizedRole) redirectParams.set("role", normalizedRole);
  if (enrollCourse) redirectParams.set("enroll_course", enrollCourse);
  if (tenant) redirectParams.set("tenant", tenant);
  if (redirectPath) redirectParams.set("redirect_url", redirectPath);
  const forceRedirectUrl = `/onboarding${redirectParams.toString() ? `?${redirectParams.toString()}` : ""}`;

  const choiceBase = new URLSearchParams();
  if (tenant) choiceBase.set("tenant", tenant);
  if (enrollCourse) choiceBase.set("enroll_course", enrollCourse);
  if (redirectPath) choiceBase.set("redirect_url", redirectPath);
  const withRole = (r: string) => {
    const p = new URLSearchParams(choiceBase);
    p.set("role", r);
    return `/sign-up?${p.toString()}`;
  };

  const roleChoices = [
    {
      href: withRole("student"),
      title: "Student",
      description: `Learn with ${academy?.name ?? "this academy"}: courses, AI tutor and certificates.`,
      icon: GraduationCap,
    },
    {
      href: withRole("teacher"),
      title: "Teacher",
      description: "Teach for this academy. You'll need the staff code from the academy owner.",
      icon: Users,
    },
  ];

  const roleLabel =
    normalizedRole === "company_admin" ? "Launch your academy" :
    normalizedRole === "teacher" ? `Join ${academy?.name ?? "the academy"} as a teacher` :
    normalizedRole === "student" ? `Join ${academy?.name ?? "the academy"}` :
    `Join ${academy?.name ?? "an academy"}`;

  return (
    <div className="flex min-h-screen bg-white overflow-hidden">
      {/* Left: Branding & Value Proposition */}
      <div className="relative hidden w-0 flex-1 lg:block bg-ink">
        <div className="absolute inset-0 z-0">
          <img
            src={bgImage}
            alt="Background"
            className="h-full w-full object-cover opacity-30 grayscale"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-ink via-ink/80 to-transparent" />
        </div>

        <div className="relative z-10 flex h-full flex-col justify-between p-16 text-white">
          <div>
            <Link href="/" className="inline-flex items-center gap-2 text-white/60 hover:text-white transition-colors group">
              <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
              Back to home
            </Link>
            <div className="mt-20 max-w-xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-brand/20 px-4 py-1 text-xs font-bold uppercase tracking-widest text-brand-text ring-1 ring-brand/30">
                <Rocket className="h-3 w-3" />
                Join the Academy
              </div>
              <h1 className="mt-8 text-5xl font-extrabold tracking-tight leading-[1.1] text-white">
                Your transformation <br />
                <span className="text-brand-electric">starts here.</span>
              </h1>
              <p className="mt-6 text-xl text-white/60 leading-relaxed">
                Get access to the AI Coach, Practice Studio, and verified certificates — built for Africa.
              </p>
            </div>
          </div>

          <div className="space-y-8">
            <div className="space-y-4">
              {[
                "Step-by-step AI workflow training",
                "AI Coach: lesson-aware assistance",
                "Practice Studio: hands-on prompt engineering",
                "Verified certificates for your career",
              ].map((feature) => (
                <div key={feature} className="flex items-center gap-3 text-white/80 font-medium">
                  <CheckCircle2 className="h-5 w-5 text-brand-text shrink-0" />
                  <span>{feature}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-white/10 pt-8">
              <p className="text-sm text-white/40 leading-relaxed">
                CreativeSites Learn is built for professionals in Zambia and across Africa — mobile-first, practical, and career-focused.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Right: Auth Form */}
      <div className="flex flex-1 flex-col justify-center px-6 py-4 sm:px-8 lg:flex-none lg:px-20 xl:px-24 bg-white">
        <div className="mx-auto w-full max-w-sm lg:w-96 flex items-center justify-center flex-col">
          {/* Logo — visible on all screen sizes */}
          <div className="mb-4 lg:mb-6 flex items-center justify-center flex-col">
            <BrandLogo variant="onLight" priority className="h-20 w-auto" />
            <h2 className="mt-6 text-3xl font-extrabold text-ink tracking-tight">{roleLabel}</h2>
            <p className="mt-2 text-sm text-slate-500">
              {normalizedRole === "company_admin"
                ? "Free during launch. Your academy is ready as soon as you finish."
                : normalizedRole
                ? "You can change account details after signing in."
                : "Choose how you'll use this academy."}
            </p>
          </div>

          {!normalizedRole ? (
            <div className="w-full space-y-3">
              {roleChoices.map((choice) => {
                const Icon = choice.icon;
                const href = choice.href;
                return (
                  <Link
                    key={choice.href}
                    href={href}
                    className="group flex w-full items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 text-left transition-all hover:border-brand/40 hover:bg-brand-soft"
                  >
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-brand-text transition-all group-hover:bg-brand group-hover:text-white">
                      <Icon className="h-6 w-6" />
                    </span>
                    <span>
                      <span className="block font-bold text-ink">{choice.title}</span>
                      <span className="mt-1 block text-xs leading-relaxed text-slate-500">{choice.description}</span>
                    </span>
                  </Link>
                );
              })}
              <p className="pt-3 text-center text-xs text-slate-500">
                Want your own academy instead?{" "}
                <Link href="/sign-up?role=company_admin" className="font-bold text-brand-text hover:underline">
                  Launch one free
                </Link>
              </p>
            </div>
          ) : (
            <div>
              <SignUp
                forceRedirectUrl={forceRedirectUrl}
                appearance={{
                  elements: {
                    formButtonPrimary:
                      "bg-brand hover:bg-brand-hover text-sm font-bold uppercase tracking-widest h-12 rounded-xl transition-all shadow-lg shadow-brand/20",
                    card: "shadow-none border-0",
                    headerTitle: "hidden",
                    headerSubtitle: "hidden",
                    socialButtonsBlockButton:
                      "h-12 rounded-xl border-slate-200 hover:bg-slate-50 text-slate-600 transition-all font-semibold",
                    formFieldInput:
                      "h-12 rounded-xl border-slate-200 focus:border-brand/30 focus:ring-brand/20 transition-all",
                    footerActionLink: "text-brand-text hover:text-brand-hover font-bold",
                    identityPreviewTextPrimary: "text-ink font-bold",
                    rootBox: "w-full",
                  },
                  layout: {
                    socialButtonsPlacement: "bottom",
                    showOptionalFields: false,
                  },
                } as any}
              />
              {normalizedRole !== "company_admin" && (
                <Link href={`/sign-up?${choiceBase.toString()}`} className="mt-4 block text-center text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-brand-text">
                  Choose a different account type
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
