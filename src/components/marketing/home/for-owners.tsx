import Link from "next/link";
import { ArrowRight, Award, Bot, Blocks, Palette, Users, Video } from "lucide-react";

const FEATURES = [
  { icon: Blocks, title: "Course Studio", text: "Build lessons from 20+ blocks: YouTube video, steps, quizzes, before/after, case studies, practice exercises and more. AI helps you draft outlines, lessons and quiz questions." },
  { icon: Bot, title: "AI tutor in every course", text: "Learners get a tutor that knows your lesson content, plus a practice studio to try what they've learned." },
  { icon: Video, title: "Live classes", text: "Schedule live sessions and classrooms for your cohorts, right inside your academy." },
  { icon: Award, title: "Quizzes & certificates", text: "Scored quizzes and a certificate when a learner completes your course." },
  { icon: Palette, title: "Your brand", text: "Your name, logo, colours and home page template, on your own academy address." },
  { icon: Users, title: "Teachers & teams", text: "Invite teachers to help you, and let companies enrol whole teams in your courses." },
];

export default function ForOwners() {
  return (
    <section id="for-owners" className="bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-12 lg:grid-cols-[1fr_2fr] lg:items-start">
          <div className="lg:sticky lg:top-28">
            <p className="text-xs font-black uppercase tracking-widest text-brand-text">For teachers, trainers & schools</p>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-ink sm:text-4xl">Everything you need to run an online academy</h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
              Sign up and your academy is ready in minutes. No coding and no video hosting costs. Free while we launch.
            </p>
            <Link href="/launch-your-academy" className="mt-6 inline-flex h-12 items-center gap-2 rounded-xl bg-brand px-6 text-sm font-bold text-white hover:bg-brand-hover">
              Launch your academy <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <ul className="grid gap-5 sm:grid-cols-2">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="rounded-3xl border border-slate-200/80 bg-slate-50/60 p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand-text">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-lg font-extrabold text-ink">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
