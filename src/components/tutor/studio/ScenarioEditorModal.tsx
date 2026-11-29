"use client";

import { Sparkles } from "lucide-react";
import type { PersonaRecord, ScenarioRecord } from "@/actions/tutor-authoring";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FlowEditorStudio } from "./FlowEditorStudio";

export function ScenarioEditorModal({
  open,
  onOpenChange,
  companyId,
  courseId,
  lessonId,
  personas,
  initialScenario,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  companyId: string;
  courseId?: string | null;
  lessonId?: string | null;
  personas: PersonaRecord[];
  initialScenario?: ScenarioRecord | null;
  onSaved: (saved: ScenarioRecord) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-black text-ink">
            <Sparkles className="h-5 w-5 text-brand-text" />
            {initialScenario ? "Edit AI Teacher Flow" : "Create AI Teacher Flow"}
          </DialogTitle>
          <DialogDescription>
            Design storyboard steps, preview as a student, run the multi-turn Simulation Lab, and publish versioned flows.
          </DialogDescription>
        </DialogHeader>

        {open && (
          <FlowEditorStudio
            key={initialScenario?.id ?? "new-flow"}
            companyId={companyId}
            courseId={courseId}
            lessonId={lessonId}
            personas={personas}
            initialScenario={initialScenario}
            onSaved={(saved) => {
              onSaved(saved);
              onOpenChange(false);
            }}
            onCancel={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
