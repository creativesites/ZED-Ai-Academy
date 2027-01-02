"use server";

import { revalidatePath } from "next/cache";
import { auth, currentUser } from "@clerk/nextjs/server";
import { createClient } from "@/lib/supabase/server";
import { sendCertificateIssued } from "@/lib/email/emailjs";
import { serverDb } from "@/server/db";
import { issueCertificate } from "@/server/learning/certificate";
import { finishLesson } from "@/server/learning/progress";
import { BRAND } from "@/lib/brand";


export async function generateCertificate(courseId: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const cert = await issueCertificate(serverDb(), userId, courseId);
  if (!cert.isNew) return { id: cert.id, public_id: cert.public_id, issued_at: cert.issued_at };
  const supabase = createClient();

  // Send certificate email (non-blocking)
  const [clerkUser, courseResult] = await Promise.all([
    currentUser(),
    supabase.from("courses").select("title, slug").eq("id", courseId).single(),
  ]);

  const email = clerkUser?.emailAddresses.find(
    (e) => e.id === clerkUser.primaryEmailAddressId
  )?.emailAddress;

  if (email && courseResult.data) {
    const firstName = clerkUser?.firstName ?? clerkUser?.fullName?.split(" ")[0] ?? "there";
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || BRAND.url;
    sendCertificateIssued({
      toEmail: email,
      toName: firstName,
      courseTitle: courseResult.data.title,
      certUrl: `${appUrl}/certificates/${cert.public_id}`,
    }).catch(console.error);
  }

  revalidatePath("/dashboard");
  if (courseResult.data?.slug) revalidatePath(`/courses/${courseResult.data.slug}/learn`);

  return { id: cert.id, public_id: cert.public_id, issued_at: cert.issued_at };
}

export async function markLessonComplete(lessonId: string, courseSlug: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  await finishLesson(serverDb(), userId, lessonId);
  revalidatePath(`/courses/${courseSlug}/learn`);
}
