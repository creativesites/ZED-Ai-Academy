"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Upload, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { submitClassroomAssignment } from "@/actions/classroom-assignments";
import { uploadClassroomFileWithSignedUrl } from "@/lib/storage/client-signed-upload";

export function AssignmentSubmitForm({
  assignmentId,
  companyId,
  companySlug,
  submissionType,
  existingRepoUrl,
  existingText,
  hasSubmission,
}: {
  assignmentId: string;
  companyId: string;
  companySlug: string;
  submissionType: string;
  existingRepoUrl?: string | null;
  existingText?: string | null;
  hasSubmission: boolean;
}) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [repoUrl, setRepoUrl] = useState(existingRepoUrl || "");
  const [notes, setNotes] = useState(existingText || "");
  const [pending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!file && !repoUrl.trim() && !notes.trim()) {
      toast.error("Please attach a file, add a repository/project link, or write submission notes.");
      return;
    }

    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.append("companyId", companyId);
        formData.append("companySlug", companySlug);
        formData.append("assignmentId", assignmentId);

        if (file) {
          try {
            const uploaded = await uploadClassroomFileWithSignedUrl(
              companyId,
              file,
              `sub-${assignmentId}`
            );
            formData.append("preUploadedFileUrl", uploaded.publicUrl);
            formData.append("preUploadedFileName", uploaded.name);
            formData.append("preUploadedFileSize", String(uploaded.size));
          } catch (uploadErr) {
            if (file.size <= 4 * 1024 * 1024) {
              formData.append("file", file);
            } else {
              throw uploadErr;
            }
          }
        }

        if (repoUrl.trim()) formData.append("repoUrl", repoUrl.trim());
        if (notes.trim()) formData.append("submissionText", notes.trim());

        await submitClassroomAssignment(formData);
        toast.success(hasSubmission ? "Submission updated" : "Assignment turned in!");
        setFile(null);
        router.refresh();
      } catch (err: any) {
        toast.error(err.message || "Failed to turn in assignment");
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {(submissionType === "file" || submissionType === "file_or_link") && (
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-ink block">
            Attach File (PDF, ZIP, Docs, Code)
          </label>
          <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-canvas px-4 py-5 cursor-pointer hover:border-brand transition-colors text-xs text-muted">
            <Upload className="h-4 w-4 text-brand-text" />
            <span>{file ? file.name : "Choose a file to upload"}</span>
            <input
              type="file"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="hidden"
            />
          </label>
        </div>
      )}

      {(submissionType === "link" || submissionType === "file_or_link") && (
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-ink block">
            Project / GitHub / Drive URL
          </label>
          <Input
            type="url"
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
            placeholder="https://github.com/..."
            className="h-10 rounded-xl border-line"
          />
        </div>
      )}

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-ink block">
          Notes for Instructor
        </label>
        <Textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={4}
          placeholder="Add any explanation, test steps, or links..."
          className="rounded-xl border-line resize-none"
        />
      </div>

      <Button
        type="submit"
        disabled={pending}
        className="w-full h-11 rounded-xl bg-brand hover:bg-brand-hover text-white font-semibold text-sm"
      >
        {pending ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Submitting...
          </>
        ) : (
          <>
            <CheckCircle2 className="mr-2 h-4 w-4" />
            {hasSubmission ? "Update Submission" : "Turn In Assignment"}
          </>
        )}
      </Button>
    </form>
  );
}
