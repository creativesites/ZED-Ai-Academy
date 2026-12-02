const FLOWS = [
  {
    title: "Launch an academy",
    steps: [
      "Create your account and name your academy.",
      "Build your first course in the Course Studio, with AI to help you draft.",
      "Publish and share your academy link with your learners.",
    ],
  },
  {
    title: "Train your team",
    steps: [
      "Pick an academy (CreativeSites Academy if you're not sure) and create your team.",
      "Share the invite link and assign courses.",
      "Follow progress on your team dashboard.",
    ],
  },
  {
    title: "Learn",
    steps: [
      "Choose a course from the catalogue.",
      "Sign up free. You join the academy that teaches it.",
      "Learn with videos, exercises, quizzes and the AI tutor, then get your certificate.",
    ],
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="bg-slate-50/80 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <p className="text-xs font-black uppercase tracking-widest text-brand-text">How it works</p>
          <h2 className="mt-3 text-3xl font-black tracking-tight text-ink sm:text-4xl">Three ways to use CS Learn</h2>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {FLOWS.map((f) => (
            <div key={f.title} className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-extrabold text-ink">{f.title}</h3>
              <ol className="mt-4 space-y-4">
                {f.steps.map((s, i) => (
                  <li key={s} className="flex gap-3 text-sm text-slate-600">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-black text-brand-text">{i + 1}</span>
                    <span className="pt-1">{s}</span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
