"use server";

import jwt from "jsonwebtoken";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { currentUser } from "@clerk/nextjs/server";
import { createServiceClient } from "@/lib/supabase/server";
import { getCurrentTenantAccess, isTeachingRole } from "@/lib/tenants/access";
import { canManageCourse } from "@/lib/courses/course-auth-server";
import {
  UUID_REGEX,
  deterministicLessonRoomName,
  evaluateBookingJitsiAccess,
  sanitizeRoomName,
} from "@/lib/live/jitsi-auth";

export type JitsiTokenRequest =
  | {
      scope: "classroom";
      companyId: string;
      cohortId?: string | null;
    }
  | {
      scope: "booking";
      bookingId: string;
    }
  | {
      scope: "lesson";
      courseId: string;
      lessonId: string;
    }
  | {
      scope: "test";
      roomName: string;
    };

export type JitsiTokenResult =
  | {
      success: true;
      token: string;
      appId: string;
      roomName: string;
      isModerator: boolean;
    }
  | {
      success: false;
      error: string;
    };

function loadJitsiConfig(): { appId: string; kid: string; privateKey: string } {
  const appId =
    process.env.JITSI_APP_ID?.trim() ||
    process.env.NEXT_PUBLIC_JITSI_APP_ID?.trim();
  const kid = process.env.JITSI_KID?.trim();

  let privateKey = process.env.JITSI_PRIVATE_KEY?.trim();
  if (!privateKey && process.env.JITSI_PRIVATE_KEY_BASE64?.trim()) {
    privateKey = Buffer.from(
      process.env.JITSI_PRIVATE_KEY_BASE64.trim(),
      "base64"
    ).toString("utf8");
  }
  if (privateKey) {
    // Support single-line env vars with escaped \n
    privateKey = privateKey.replace(/\\n/g, "\n");
  }

  // Dev-only fallback to local key file when env vars aren't configured yet
  if (!privateKey && process.env.NODE_ENV !== "production") {
    const privateKeyPath = path.join(process.cwd(), "jitsi", "private-key.pk");
    if (fs.existsSync(privateKeyPath)) {
      privateKey = fs.readFileSync(privateKeyPath, "utf8");
    }
  }

  if (!appId || !kid || !privateKey) {
    throw new Error(
      "Jitsi JaaS credentials are not configured. Set JITSI_APP_ID, JITSI_KID, and JITSI_PRIVATE_KEY."
    );
  }

  return { appId, kid, privateKey };
}

/**
 * Generates a scoped Jitsi JaaS JWT.
 * Moderator privileges and room names are ALWAYS derived server-side from
 * tenant/booking/course authorization — never trusted from client arguments.
 */
export async function generateJitsiToken(
  request: JitsiTokenRequest
): Promise<JitsiTokenResult> {
  try {
    const user = await currentUser();
    if (!user) {
      return { success: false, error: "Unauthorized. Please sign in." };
    }

    const { appId, kid, privateKey } = loadJitsiConfig();
    const service = createServiceClient();

    let resolvedRoomName = "";
    let isModerator = false;

    if (request.scope === "classroom") {
      const access = await getCurrentTenantAccess(request.companyId);
      if (!access || (!access.isSuperAdmin && !access.isMember)) {
        return {
          success: false,
          error: "You do not have access to this academy classroom.",
        };
      }

      isModerator = Boolean(
        access.isSuperAdmin || access.isOwner || isTeachingRole(access.tenantRole)
      );

      const isCohortScoped = Boolean(
        request.cohortId && request.cohortId !== "all"
      );

      if (isCohortScoped) {
        const { data: group } = await service
          .from("classroom_groups")
          .select("is_session_active, active_room_name")
          .eq("id", request.cohortId!)
          .eq("company_id", request.companyId)
          .maybeSingle();

        if (!group?.is_session_active || !group.active_room_name) {
          return {
            success: false,
            error: "No active live session for this class.",
          };
        }

        // Verify learner belongs to the cohort (instructors/admins may join any cohort)
        if (!isModerator) {
          const { data: memberRow } = await service
            .from("classroom_group_members")
            .select("profile_id")
            .eq("group_id", request.cohortId!)
            .eq("profile_id", user.id)
            .maybeSingle();

          // If the cohort has explicit members, enforce membership
          const { count: cohortMemberCount } = await service
            .from("classroom_group_members")
            .select("profile_id", { count: "exact", head: true })
            .eq("group_id", request.cohortId!);

          if ((cohortMemberCount ?? 0) > 0 && !memberRow) {
            return {
              success: false,
              error: "You are not enrolled in this class cohort.",
            };
          }
        }

        resolvedRoomName = sanitizeRoomName(group.active_room_name);
      } else {
        const { data: company } = await service
          .from("companies")
          .select("is_session_active, active_room_name")
          .eq("id", request.companyId)
          .maybeSingle();

        if (!company?.is_session_active || !company.active_room_name) {
          return {
            success: false,
            error: "No active live session for this academy.",
          };
        }

        resolvedRoomName = sanitizeRoomName(company.active_room_name);
      }
    } else if (request.scope === "booking") {
      if (!UUID_REGEX.test(request.bookingId)) {
        return {
          success: false,
          error: "Invalid live session booking identifier.",
        };
      }

      const [{ data: profile }, { data: booking }] = await Promise.all([
        service.from("profiles").select("role").eq("id", user.id).maybeSingle(),
        service
          .from("live_session_bookings")
          .select("id, learner_id, instructor_id, status, starts_at, ends_at")
          .eq("id", request.bookingId)
          .maybeSingle(),
      ]);

      const isSuperAdmin = profile?.role === "super_admin";
      const decision = evaluateBookingJitsiAccess({
        userId: user.id,
        isSuperAdmin,
        booking,
      });

      if (!decision.ok) {
        return { success: false, error: decision.error };
      }

      isModerator = decision.isModerator;
      resolvedRoomName = decision.roomName;
    } else if (request.scope === "lesson") {
      if (!UUID_REGEX.test(request.courseId) || !UUID_REGEX.test(request.lessonId)) {
        return { success: false, error: "Invalid course or lesson identifier." };
      }

      // Verify the lesson belongs to the specified course
      const { data: lessonRow } = await service
        .from("lessons")
        .select("id, is_preview, modules!inner(course_id)")
        .eq("id", request.lessonId)
        .eq("modules.course_id", request.courseId)
        .maybeSingle();

      if (!lessonRow) {
        return { success: false, error: "Lesson not found in this course." };
      }

      const [{ allowed: isManager }, { data: enrollment }] = await Promise.all([
        canManageCourse(service, request.courseId, user.id),
        service
          .from("enrollments")
          .select("id, status")
          .eq("course_id", request.courseId)
          .eq("user_id", user.id)
          .eq("status", "active")
          .maybeSingle(),
      ]);

      if (!isManager && !enrollment) {
        return {
          success: false,
          error: "Enroll in this course to join the live lesson studio.",
        };
      }

      isModerator = isManager;
      resolvedRoomName = deterministicLessonRoomName(request.lessonId);
    } else if (request.scope === "test") {
      const { data: profile } = await service
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();
      const isSuperAdmin = profile?.role === "super_admin";

      if (process.env.NODE_ENV === "production" && !isSuperAdmin) {
        return {
          success: false,
          error: "Test studio is restricted to super admins in production.",
        };
      }

      isModerator = isSuperAdmin || process.env.NODE_ENV !== "production";
      resolvedRoomName = sanitizeRoomName(request.roomName);
    } else {
      return { success: false, error: "Invalid Jitsi token scope." };
    }

    const nowSec = Math.floor(Date.now() / 1000);
    const jwtToken = jwt.sign(
      {
        aud: "jitsi",
        context: {
          user: {
            id: user.id,
            name:
              `${user.firstName || ""} ${user.lastName || ""}`.trim() ||
              user.username ||
              "Anonymous",
            avatar: user.imageUrl || "",
            email: user.emailAddresses[0]?.emailAddress || "",
            moderator: isModerator ? "true" : "false",
          },
          features: {
            livestreaming: isModerator ? "true" : "false",
            recording: isModerator ? "true" : "false",
            transcription: isModerator ? "true" : "false",
            "outbound-call": "false",
          },
        },
        iss: "chat",
        room: resolvedRoomName,
        sub: appId,
        exp: nowSec + 90 * 60, // 90-minute scoped session window
        nbf: nowSec - 10,
      },
      privateKey,
      {
        algorithm: "RS256",
        header: { kid, typ: "JWT", alg: "RS256" },
      }
    );

    return {
      success: true,
      token: jwtToken,
      appId,
      roomName: resolvedRoomName,
      isModerator,
    };
  } catch (error: any) {
    console.error("Error generating Jitsi token:", error);
    return {
      success: false,
      error: error?.message || "Failed to generate session token.",
    };
  }
}

export type PublicLiveDemoResult =
  | {
      success: true;
      token: string;
      appId: string;
      roomName: string;
      displayName: string;
      durationSeconds: number;
      expiresAt: number;
    }
  | {
      success: false;
      error: string;
    };

const PUBLIC_DEMO_DURATION_SECONDS = 10 * 60; // Strict 10-minute sandbox window
const PUBLIC_DEMO_ROOM_PATTERN = /^cslearn-demo-[a-z0-9]{6,16}$/;

/**
 * Generates a strictly time-boxed (10-minute) Jitsi JaaS JWT for the public /live-class
 * interactive showcase. Recording, livestreaming, transcription, and outbound calls are
 * permanently disabled on public demo tokens, and room names are locked to the
 * `cslearn-demo-*` sandbox namespace so real academy classrooms cannot be accessed.
 */
export async function generatePublicLiveDemoToken(input?: {
  displayName?: string;
  roomName?: string;
}): Promise<PublicLiveDemoResult> {
  try {
    const { appId, kid, privateKey } = loadJitsiConfig();

    let signedInUser: Awaited<ReturnType<typeof currentUser>> = null;
    try {
      signedInUser = await currentUser();
    } catch {
      signedInUser = null;
    }

    const rawName = (input?.displayName ?? "").trim().slice(0, 60);
    const clerkName = signedInUser
      ? `${signedInUser.firstName || ""} ${signedInUser.lastName || ""}`.trim() ||
        signedInUser.username ||
        ""
      : "";
    const displayName = rawName || clerkName || "Guest Educator";

    const requestedRoom = (input?.roomName ?? "").trim().toLowerCase();
    const resolvedRoomName = PUBLIC_DEMO_ROOM_PATTERN.test(requestedRoom)
      ? requestedRoom
      : `cslearn-demo-${crypto.randomBytes(5).toString("hex")}`;

    const participantId = signedInUser?.id || `guest-${crypto.randomBytes(6).toString("hex")}`;
    const nowSec = Math.floor(Date.now() / 1000);
    const expSec = nowSec + PUBLIC_DEMO_DURATION_SECONDS;

    const jwtToken = jwt.sign(
      {
        aud: "jitsi",
        context: {
          user: {
            id: participantId,
            name: displayName,
            avatar: signedInUser?.imageUrl || "",
            email: signedInUser?.emailAddresses?.[0]?.emailAddress || "",
            moderator: "true",
          },
          features: {
            livestreaming: "false",
            recording: "false",
            transcription: "false",
            "outbound-call": "false",
          },
        },
        iss: "chat",
        room: resolvedRoomName,
        sub: appId,
        exp: expSec,
        nbf: nowSec - 10,
      },
      privateKey,
      {
        algorithm: "RS256",
        header: { kid, typ: "JWT", alg: "RS256" },
      }
    );

    return {
      success: true,
      token: jwtToken,
      appId,
      roomName: resolvedRoomName,
      displayName,
      durationSeconds: PUBLIC_DEMO_DURATION_SECONDS,
      expiresAt: expSec * 1000,
    };
  } catch (error: any) {
    console.error("Error generating public live demo token:", error);
    return {
      success: false,
      error: error?.message || "Live classroom demo is temporarily unavailable.",
    };
  }
}
