"use server";

import { revalidatePath } from "next/cache";
import { aiJson } from "@/lib/ai/call";
import { STUDY_PACK_SCHEMA } from "@/lib/ai/generation/schemas";
import type { Json } from "@/types/database";
import { requireTenantMember, requireTenantTeacher, isTeachingRole } from "@/lib/tenants/access";
import { createServiceClient } from "@/lib/supabase/server";
import { extractTextFromMaterialUrl } from "@/lib/ai/extract-document-text";

export interface StudyPack {
  id: string;
  company_id: string;
  cohort_id: string | null;
  course_id: string | null;
  title: string;
  summary: string | null;
  concepts: Array<{ term: string; explanation: string }>;
  flashcards: Array<{ front: string; back: string }>;
  quiz_questions: Array<{
    question: string;
    options: string[];
    correct_index: number;
    explanation: string;
  }>;
  is_published: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

import { getLearnerCohortIds } from "@/lib/classroom/authz-helpers";

export async function getStudyPacks(
  companyId: string,
  cohortId?: string | null
): Promise<StudyPack[]> {
  const { userId, supabase, tenantRole, isSuperAdmin, isOwner } = await requireTenantMember(companyId);
  const isFaculty = isSuperAdmin || isOwner || isTeachingRole(tenantRole);

  let query = supabase
    .from("classroom_study_packs")
    .select("*")
    .eq("company_id", companyId)
    .order("created_at", { ascending: false });

  if (!isFaculty) {
    query = query.eq("is_published", true);
    const learnerCohorts = await getLearnerCohortIds(supabase, companyId, userId);
    if (cohortId && cohortId !== "all") {
      query = learnerCohorts.includes(cohortId)
        ? query.or(`cohort_id.eq.${cohortId},cohort_id.is.null`)
        : query.is("cohort_id", null);
    } else if (learnerCohorts.length > 0) {
      query = query.or(`cohort_id.is.null,cohort_id.in.(${learnerCohorts.join(",")})`);
    } else {
      query = query.is("cohort_id", null);
    }
  } else if (cohortId && cohortId !== "all") {
    query = query.or(`cohort_id.eq.${cohortId},cohort_id.is.null`);
  }

  const { data, error } = await query;
  if (error) {
    console.error("Failed to fetch study packs:", error);
    return [];
  }

  return (data ?? []) as any[];
}

export async function generateClassStudyPack(params: {
  companyId: string;
  companySlug: string;
  cohortId?: string | null;
  topic: string;
  documentIds?: string[];
}) {
  const { companyId, companySlug, cohortId, topic, documentIds = [] } = params;
  const { userId, supabase } = await requireTenantTeacher(companyId);

  let contextText = `Class topic: ${topic}`;

  // If documents were chosen, ground in stored extracted_text (or extract on demand from Storage)
  if (documentIds.length > 0) {
    const serviceClient = createServiceClient();
    const { data: docs, error: docErr } = await (serviceClient as any)
      .from("classroom_materials")
      .select("id, title, description, tags, file_url, extracted_text")
      .eq("company_id", companyId)
      .in("id", documentIds);

    const safeDocs =
      docErr?.message?.includes("extracted_text")
        ? (
            await supabase
              .from("classroom_materials")
              .select("id, title, description, tags, file_url")
              .eq("company_id", companyId)
              .in("id", documentIds)
          ).data
        : docs;

    if (safeDocs && safeDocs.length > 0) {
      contextText += "\n\nGrounded Reference Documents:\n";
      for (const d of safeDocs as any[]) {
        let excerpt = String(d.extracted_text || "").trim();
        if (!excerpt && d.file_url) {
          excerpt = await extractTextFromMaterialUrl(
            serviceClient,
            d.file_url,
            null,
            d.title
          );
        }
        contextText += `\n=== Source: ${d.title} ===\nNotes: ${d.description || "N/A"}\nTags: ${(d.tags || []).join(", ")}\n${excerpt ? `Document Excerpt:\n${excerpt.slice(0, 4000)}\n` : ""}`;
      }
    }
  }

  const systemInstruction = `You are an elite academic curriculum architect and AI tutor for professional students.
You generate comprehensive, high-yield Class Study Packs designed to help students master complex subjects.

Return ONLY a valid JSON object. Do not wrap in markdown or add conversational filler.`;

  const prompt = `Generate a complete revision study pack based on the provided class context:

${contextText}

The JSON response MUST have this exact schema:
{
  "title": "A compelling, academic title for this study pack",
  "summary": "A 2-3 paragraph concise executive summary of the core concepts, practical implications, and mastery goals.",
  "concepts": [
    {
      "term": "Concept or keyword",
      "explanation": "Clear, precise explanation with real-world application."
    }
  ],
  "flashcards": [
    {
      "front": "A targeted question or prompt testing recall or application",
      "back": "The clear, complete answer and intuition"
    }
  ],
  "quiz_questions": [
    {
      "question": "A multiple choice test question",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correct_index": 0,
      "explanation": "Detailed explanation of why the correct option is right and the others are incorrect"
    }
  ]
}

Provide 4-6 key concepts, 6-8 flashcards, and 4-5 multiple choice quiz questions.`;

  try {
    const { data } = await aiJson(
      "lessonContent",
      { contents: prompt, systemInstruction, responseJsonSchema: STUDY_PACK_SCHEMA },
      { meter: { companyId, userId } },
    );
    const parsed = data as {
      title?: string;
      summary?: string;
      concepts?: Json[];
      flashcards?: Json[];
      quiz_questions?: Json[];
    };

    const serviceClient = createServiceClient();
    const { data: createdPack, error: insertError } = await serviceClient
      .from("classroom_study_packs")
      .insert({
        company_id: companyId,
        cohort_id: cohortId && cohortId !== "all" ? cohortId : null,
        title: parsed.title || `${topic} Study Pack`,
        summary: parsed.summary || "",
        concepts: parsed.concepts || [],
        flashcards: parsed.flashcards || [],
        quiz_questions: parsed.quiz_questions || [],
        is_published: true,
        created_by: userId,
      })
      .select()
      .single();

    if (insertError) {
      console.error("Failed to save study pack:", insertError);
      throw new Error(insertError.message);
    }

    // Dispatch notification to students
    try {
      let studentIds: string[] = [];
      if (cohortId && cohortId !== "all") {
        const { data: groupMembers } = await supabase
          .from("classroom_group_members")
          .select("profile_id")
          .eq("group_id", cohortId);
        studentIds = (groupMembers ?? [])
          .map((m: any) => m.profile_id)
          .filter((pid: string) => pid && pid !== userId);
      } else {
        const { data: members } = await supabase
          .from("company_members")
          .select("profile_id")
          .eq("company_id", companyId)
          .eq("status", "active")
          .eq("role", "learner");
        studentIds = (members ?? [])
          .map((m: any) => m.profile_id)
          .filter((pid: string) => pid && pid !== userId);
      }

      if (studentIds.length > 0) {
        const notifs = studentIds.map((pid) => ({
          user_id: pid,
          type: "study_pack",
          title: "✨ New AI Study Pack Available",
          body: `A new study pack for "${parsed.title || topic}" is now ready in your classroom.`,
          data: {
            company_id: companyId,
            company_slug: companySlug,
            study_pack_id: (createdPack as any).id,
            url: `/academy/${companySlug}/classroom?tab=overview`,
          },
        }));
        await supabase.from("notifications").insert(notifs as any);
      }
    } catch (notifErr) {
      console.warn("Could not dispatch study pack notifications:", notifErr);
    }

    revalidatePath(`/academy/${companySlug}/classroom`);
    return createdPack as StudyPack;
  } catch (err: any) {
    console.error("AI Study pack generation failed:", err);
    throw new Error(err.message || "Failed to generate class study pack");
  }
}

export async function deleteStudyPack(
  studyPackId: string,
  companyId: string,
  companySlug: string
) {
  const { supabase } = await requireTenantTeacher(companyId);

  const { error } = await supabase
    .from("classroom_study_packs")
    .delete()
    .eq("id", studyPackId)
    .eq("company_id", companyId);

  if (error) throw new Error(error.message);

  revalidatePath(`/academy/${companySlug}/classroom`);
  return { success: true };
}

export async function recordStudyPackAttempt(params: {
  companyId: string;
  studyPackId: string;
  score: number;
  totalQuestions: number;
  answers: number[];
}): Promise<{ saved: boolean; id?: string }> {
  const { userId } = await requireTenantMember(params.companyId);
  const serviceClient = createServiceClient();

  const { data, error } = await (serviceClient as any)
    .from("classroom_study_pack_attempts")
    .insert({
      study_pack_id: params.studyPackId,
      company_id: params.companyId,
      student_id: userId,
      score: Math.max(0, Math.round(params.score)),
      total_questions: Math.max(1, Math.round(params.totalQuestions)),
      answers_json: params.answers,
    })
    .select("id")
    .single();

  if (error) {
    // Gracefully no-op before 20261129010000 migration is applied
    if (error.code === "42P01" || error.code === "PGRST205") {
      return { saved: false };
    }
    throw new Error(error.message);
  }

  return { saved: true, id: data?.id };
}

export async function getMyStudyPackAttempts(
  companyId: string,
  studyPackIds: string[]
): Promise<Record<string, { score: number; total_questions: number; created_at: string }>> {
  if (studyPackIds.length === 0) return {};
  const { userId } = await requireTenantMember(companyId);
  const serviceClient = createServiceClient();

  const { data, error } = await (serviceClient as any)
    .from("classroom_study_pack_attempts")
    .select("study_pack_id, score, total_questions, created_at")
    .eq("company_id", companyId)
    .eq("student_id", userId)
    .in("study_pack_id", studyPackIds)
    .order("created_at", { ascending: false });

  if (error || !Array.isArray(data)) return {};

  const map: Record<string, { score: number; total_questions: number; created_at: string }> = {};
  for (const row of data) {
    if (!map[row.study_pack_id]) {
      map[row.study_pack_id] = {
        score: row.score,
        total_questions: row.total_questions,
        created_at: row.created_at,
      };
    }
  }
  return map;
}
