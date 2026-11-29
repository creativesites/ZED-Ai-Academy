import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, ExternalLink, FileText } from "lucide-react";
import { requireMember } from "@/lib/tenants/context";
import { loadStudentAssignmentDetail } from "@/lib/classroom/student-data";
import { classroomPath } from "@/lib/routes";
import { DEFAULT_TIMEZONE, formatDateTimeInTimezone } from "@/lib/time/weekdays";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { AssignmentSubmitForm } from "@/components/classroom/assignments/AssignmentSubmitForm";

export const metadata = {
  title: "Assignment Details — Classroom",
};

export default async function ClassroomAssignmentDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ domain: string; id: string }>;
  searchParams: Promise<{ group?: string }>;
}) {
  const { domain, id } = await params;
  const { group } = await searchParams;
  const ctx = await requireMember(domain);

  const detail = await loadStudentAssignmentDetail({
    companyId: ctx.company.id,
    assignmentId: id,
    userId: ctx.userId,
    isTeacher: ctx.isTeacher,
  });

  if (!detail) {
    notFound();
  }

  const { assignment, submission } = detail;
  const rubric: { title?: string; criterion?: string; points?: number; maxPoints?: number; description?: string }[] =
    Array.isArray(assignment.rubric) ? (assignment.rubric as any[]) : [];
  const attachments: { name: string; url: string }[] = Array.isArray(assignment.attachments)
    ? (assignment.attachments as any[])
    : [];

  const groupSuffix =
    group && group !== "all" ? `?group=${encodeURIComponent(group)}` : "";
  const isOverdue = !submission && new Date(assignment.due_date).getTime() < Date.now();
  const status = submission?.status || (isOverdue ? "overdue" : "pending");

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <Link
        href={classroomPath(ctx.company.slug, `/assignments${groupSuffix}`, ctx.basePath)}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to assignments</span>
      </Link>

      <PageHeader
        eyebrow={ctx.company.name}
        title={assignment.title}
        description={`Due ${formatDateTimeInTimezone(assignment.due_date, DEFAULT_TIMEZONE)} (CAT) · ${assignment.max_points} points`}
        actions={<StatusBadge status={status} />}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-ink">Instructions</h2>
            <p className="text-sm text-charcoal whitespace-pre-wrap leading-relaxed">
              {assignment.description || "Follow the class instructions and turn in your work before the due date."}
            </p>

            {attachments.length > 0 && (
              <div className="pt-3 border-t border-line space-y-2">
                <p className="text-xs font-semibold text-muted uppercase tracking-wider">
                  Reference Files
                </p>
                <div className="flex flex-wrap gap-2">
                  {attachments.map((att, idx) => (
                    <a
                      key={idx}
                      href={att.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs font-medium text-ink hover:border-brand"
                    >
                      <FileText className="h-3.5 w-3.5 text-brand-text" />
                      <span>{att.name || "Attachment"}</span>
                      <ExternalLink className="h-3 w-3 text-muted" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </section>

          {rubric.length > 0 && (
            <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6 space-y-3">
              <h2 className="text-base font-bold text-ink">Grading Rubric</h2>
              <div className="divide-y divide-line">
                {rubric.map((item, idx) => (
                  <div key={idx} className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        {item.title || item.criterion || `Criterion ${idx + 1}`}
                      </p>
                      {item.description && (
                        <p className="text-xs text-muted mt-0.5">{item.description}</p>
                      )}
                    </div>
                    <span className="shrink-0 rounded-md bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand-text">
                      {item.points ?? item.maxPoints ?? 0} pts
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <div className="space-y-6">
          {submission && (
            <section className="rounded-2xl border border-line bg-surface p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-ink">Your Submission</h2>
                <StatusBadge status={submission.status} />
              </div>

              {submission.grade !== null && (
                <div className="rounded-xl bg-brand-soft/60 border border-brand/20 p-3">
                  <p className="text-xs font-medium text-muted">Score</p>
                  <p className="text-2xl font-bold text-ink tabular-nums">
                    {submission.grade} / {assignment.max_points}
                  </p>
                </div>
              )}

              {submission.feedback && (
                <div className="rounded-xl bg-canvas border border-line p-3 space-y-1">
                  <p className="text-[11px] font-semibold text-muted uppercase tracking-wider">
                    Instructor Feedback
                  </p>
                  <p className="text-xs text-ink whitespace-pre-wrap">{submission.feedback}</p>
                </div>
              )}

              {submission.file_url && (
                <a
                  href={submission.file_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-text hover:underline"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>{submission.file_name || "Submitted file"}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}

              {submission.submitted_at && (
                <p className="text-[11px] text-muted flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  Turned in {formatDateTimeInTimezone(submission.submitted_at, DEFAULT_TIMEZONE)}
                </p>
              )}
            </section>
          )}

          {submission?.status !== "graded" && (
            <section className="rounded-2xl border border-line bg-surface p-5 space-y-4">
              <h2 className="text-sm font-bold text-ink">
                {submission?.status === "resubmit_requested"
                  ? "Resubmit Your Work"
                  : submission
                    ? "Update Submission"
                    : "Turn In Work"}
              </h2>
              <AssignmentSubmitForm
                assignmentId={assignment.id}
                companyId={ctx.company.id}
                companySlug={ctx.company.slug}
                submissionType={assignment.submission_type}
                existingRepoUrl={submission?.repo_url}
                existingText={submission?.submission_text}
                hasSubmission={Boolean(submission)}
              />
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
