import { ChevronDown } from "lucide-react";

const FAQ = [
  { q: "What is CS Learn?", a: "CS Learn (CreativeSites Learn) is a platform where teachers, trainers, schools and companies run their own online academies. Each academy has its own courses, teachers, AI tutor and learners." },
  { q: "How much does it cost?", a: "Everything is free while we launch: creating an academy, setting up a team and joining courses. We'll give plenty of notice before any paid plans start." },
  { q: "Do I need technical skills to build a course?", a: "No. You build lessons by adding blocks such as video, text, steps, quizzes and exercises. AI can draft an outline, lessons and quiz questions for you to edit." },
  { q: "Why do I join an academy instead of CS Learn itself?", a: "Every course belongs to an academy, so you learn with that academy's teachers, classmates and AI tutor. If you're not sure where to start, choose CreativeSites Academy, our own academy of practical AI courses." },
  { q: "How does team training work?", a: "A manager creates a team inside an academy and shares an invite link. Staff join with the link, get the assigned courses automatically, and the manager sees progress, quiz scores and certificates on a dashboard." },
  { q: "Can I learn on my phone?", a: "Yes. Courses, the AI tutor and quizzes all work on a phone or a laptop." },
  { q: "Will I get a certificate?", a: "Yes. When you complete a course you get a certificate you can download and share." },
];

export default function HomeFaq() {
  return (
    <section id="faq" className="bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <div className="mb-10 text-center">
          <p className="text-xs font-black uppercase tracking-widest text-brand-text">FAQ</p>
          <h2 className="mt-3 text-3xl font-black tracking-tight text-ink sm:text-4xl">Questions, answered</h2>
        </div>
        <div className="divide-y divide-slate-200 rounded-3xl border border-slate-200 bg-white">
          {FAQ.map(({ q, a }) => (
            <details key={q} className="group p-5 sm:p-6">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold text-ink">
                {q}
                <ChevronDown className="h-5 w-5 shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
