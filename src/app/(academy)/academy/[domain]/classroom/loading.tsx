export default function ClassroomLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 animate-pulse">
      <div className="space-y-2 border-b border-slate-200 pb-5">
        <div className="h-3 w-28 rounded-full bg-slate-200" />
        <div className="h-8 w-64 rounded-xl bg-slate-200" />
      </div>
      <div className="h-36 rounded-2xl bg-slate-200" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="h-44 rounded-2xl bg-slate-200" />
          <div className="h-52 rounded-2xl bg-slate-200" />
        </div>
        <div className="space-y-4">
          <div className="h-52 rounded-2xl bg-slate-200" />
          <div className="h-44 rounded-2xl bg-slate-200" />
        </div>
      </div>
    </div>
  );
}
