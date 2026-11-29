"use server";

import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/server";
import { requireTenantMember, requireTenantTeacher, isTeachingRole } from "@/lib/tenants/access";
import {
  signClassroomStorageUrls,
  uploadFileToClassroomBucket,
} from "@/lib/storage/classroom-bucket";
import { getLearnerCohortIds, validatePreUploadedPath } from "@/lib/classroom/authz-helpers";

export interface ClassroomChannel {
  id: string;
  company_id: string;
  cohort_id: string | null;
  name: string;
  display_name: string;
  description: string | null;
  icon: string;
  is_default: boolean;
  created_by: string | null;
  created_at: string;
  cohort?: {
    id: string;
    name: string;
  } | null;
}

export interface MessageAttachment {
  name: string;
  url: string;
  size?: number;
  type?: string;
}

export interface ClassroomMessage {
  id: string;
  channel_id: string;
  company_id: string;
  user_id: string;
  content: string;
  attachments: MessageAttachment[];
  is_pinned: boolean;
  reply_to_id: string | null;
  created_at: string;
  updated_at: string;
  user?: {
    id: string;
    full_name: string | null;
    avatar_url: string | null;
    role?: string;
  } | null;
}

const DEFAULT_CHANNELS = [
  {
    name: "general",
    display_name: "General Discussion",
    description: "Open lounge for all cohort members, questions and casual chat.",
    icon: "message-square",
    is_default: true,
  },
  {
    name: "homework-help",
    display_name: "Homework & Assignment Help",
    description: "Ask questions, share blockers, and collaborate on assignments.",
    icon: "help-circle",
    is_default: true,
  },
  {
    name: "project-showcase",
    display_name: "Project Showcase",
    description: "Share what you've built, show demos, and receive peer feedback.",
    icon: "sparkles",
    is_default: true,
  },
  {
    name: "resources",
    display_name: "Study Resources",
    description: "Useful articles, repositories, documentation, and cheat sheets.",
    icon: "book-open",
    is_default: true,
  },
];

async function verifyChannelAccess(
  supabase: ReturnType<typeof createServiceClient>,
  channelId: string,
  companyId: string,
  userId: string,
  isFaculty: boolean
) {
  const { data: channel, error } = await supabase
    .from("classroom_channels")
    .select("id, company_id, cohort_id")
    .eq("id", channelId)
    .eq("company_id", companyId)
    .maybeSingle();

  if (error || !channel) {
    throw new Error("Discussion channel not found in this academy.");
  }

  if (!isFaculty && channel.cohort_id) {
    const learnerCohorts = await getLearnerCohortIds(supabase, companyId, userId);
    if (!learnerCohorts.includes(channel.cohort_id)) {
      throw new Error("You do not have access to this cohort channel.");
    }
  }

  return channel;
}

export async function getClassroomChannels(
  companyId: string,
  cohortId?: string | null
): Promise<ClassroomChannel[]> {
  const { userId, tenantRole, isSuperAdmin, isOwner, supabase } = await requireTenantMember(companyId);
  const isFaculty = isSuperAdmin || isOwner || isTeachingRole(tenantRole);

  let query = supabase
    .from("classroom_channels")
    .select(`
      *,
      cohort:classroom_groups(id, name)
    `)
    .eq("company_id", companyId);

  if (!isFaculty) {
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

  const { data, error } = await query
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Fetch channels error:", error);
    return [];
  }

  if (!data || data.length === 0) {
    try {
      // Guard against concurrent seed races by checking existing academy-wide channels first
      const { data: existingGlobal } = await supabase
        .from("classroom_channels")
        .select("*, cohort:classroom_groups(id, name)")
        .eq("company_id", companyId)
        .is("cohort_id", null);

      if (existingGlobal && existingGlobal.length > 0) {
        return existingGlobal;
      }

      const inserts = DEFAULT_CHANNELS.map((ch) => ({
        company_id: companyId,
        cohort_id: null,
        name: ch.name,
        display_name: ch.display_name,
        description: ch.description,
        icon: ch.icon,
        is_default: ch.is_default,
      }));

      const { data: seeded, error: seedError } = await supabase
        .from("classroom_channels")
        .insert(inserts as any)
        .select(`*, cohort:classroom_groups(id, name)`);

      if (!seedError && seeded) {
        return seeded;
      }
    } catch (seedErr) {
      console.error("Auto-seed channels failed:", seedErr);
    }
  }

  // Dedupe default channels if previous concurrent loads inserted duplicates
  const seenDefaultNames = new Set<string>();
  return (data ?? []).filter((ch: any) => {
    if (!ch.cohort_id && ch.is_default) {
      if (seenDefaultNames.has(ch.name)) return false;
      seenDefaultNames.add(ch.name);
    }
    return true;
  });
}

export async function createClassroomChannel(formData: FormData) {
  const companyId = formData.get("companyId") as string;
  const companySlug = formData.get("companySlug") as string;
  const { userId, supabase } = await requireTenantTeacher(companyId);

  const displayName = (formData.get("displayName") as string)?.trim();
  const description = (formData.get("description") as string)?.trim() || null;
  const cohortIdRaw = formData.get("cohortId") as string;
  const cohortId = cohortIdRaw && cohortIdRaw !== "all" ? cohortIdRaw : null;

  if (!displayName) throw new Error("Channel name is required.");

  const name = displayName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  const { data: channel, error } = await supabase
    .from("classroom_channels")
    .insert({
      company_id: companyId,
      cohort_id: cohortId,
      name,
      display_name: displayName,
      description,
      icon: "hash",
      is_default: false,
      created_by: userId,
    } as any)
    .select(`*, cohort:classroom_groups(id, name)`)
    .single();

  if (error) {
    console.error("Create channel error:", error);
    throw new Error(error.message);
  }

  revalidatePath(`/academy/${companySlug}/classroom`);
  revalidatePath(`/academy/${companySlug}/classroom/community`);
  return { success: true, channel };
}

export async function getClassroomMessages(
  channelId: string,
  companyId: string,
  limit: number = 100
): Promise<ClassroomMessage[]> {
  const { userId, tenantRole, isSuperAdmin, isOwner, supabase } = await requireTenantMember(companyId);
  const isFaculty = isSuperAdmin || isOwner || isTeachingRole(tenantRole);

  await verifyChannelAccess(supabase, channelId, companyId, userId, isFaculty);

  const { data, error } = await supabase
    .from("classroom_messages")
    .select(`
      *,
      user:profiles!classroom_messages_user_id_fkey(id, full_name, avatar_url, role)
    `)
    .eq("channel_id", channelId)
    .eq("company_id", companyId)
    .order("created_at", { ascending: true })
    .limit(limit);

  if (error) {
    console.error("Fetch messages error:", error);
    return [];
  }

  const rows = (data ?? []).map((msg: any) => ({
    ...msg,
    attachments: Array.isArray(msg.attachments) ? msg.attachments : [],
  }));

  const urlsToSign: Array<string | null | undefined> = [];
  for (const msg of rows) {
    for (const att of msg.attachments) {
      urlsToSign.push(att?.url);
    }
  }

  if (urlsToSign.length > 0) {
    const serviceClient = createServiceClient();
    const signedMap = await signClassroomStorageUrls(serviceClient, urlsToSign);
    return rows.map((msg) => ({
      ...msg,
      attachments: msg.attachments.map((att: any) => ({
        ...att,
        url: att?.url ? (signedMap.get(att.url) ?? att.url) : att?.url,
      })),
    }));
  }

  return rows;
}

export async function postClassroomMessage(formData: FormData) {
  const companyId = formData.get("companyId") as string;
  const channelId = formData.get("channelId") as string;
  const content = (formData.get("content") as string)?.trim();
  const replyToId = (formData.get("replyToId") as string)?.trim() || null;

  const { userId, tenantRole, isSuperAdmin, isOwner, supabase } = await requireTenantMember(companyId);
  const isFaculty = isSuperAdmin || isOwner || isTeachingRole(tenantRole);

  if (!channelId) throw new Error("Channel ID is required.");

  await verifyChannelAccess(supabase, channelId, companyId, userId, isFaculty);

  if (replyToId) {
    const { data: parentMsg } = await supabase
      .from("classroom_messages")
      .select("id")
      .eq("id", replyToId)
      .eq("channel_id", channelId)
      .eq("company_id", companyId)
      .maybeSingle();
    if (!parentMsg) throw new Error("Reply target message not found.");
  }

  const attachments: MessageAttachment[] = [];
  const preUrl = (formData.get("preUploadedFileUrl") as string)?.trim();
  const preName = (formData.get("preUploadedFileName") as string)?.trim();
  const preSize = parseInt((formData.get("preUploadedFileSize") as string) || "0", 10);
  const preType = (formData.get("preUploadedFileType") as string)?.trim();
  const file = formData.get("file") as File | null;

  if (preUrl && preName) {
    const validatedPath = validatePreUploadedPath(preUrl, `${companyId}/discussions/${userId}/`);
    attachments.push({
      name: preName,
      url: validatedPath,
      size: Number.isFinite(preSize) ? preSize : 0,
      type: preType || "application/octet-stream",
    });
  } else if (file && file.size > 0) {
    const cleanFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
    const filePath = `${companyId}/discussions/${userId}/${channelId}_${Date.now()}_${cleanFileName}`;
    const serviceClient = createServiceClient();
    const { publicUrl } = await uploadFileToClassroomBucket(serviceClient, filePath, file, false);

    attachments.push({
      name: file.name,
      url: publicUrl,
      size: file.size,
      type: file.type || "application/octet-stream",
    });
  }

  if (!content && attachments.length === 0) {
    throw new Error("Message cannot be empty.");
  }

  const { data: newMsg, error } = await supabase
    .from("classroom_messages")
    .insert({
      channel_id: channelId,
      company_id: companyId,
      user_id: userId,
      content: content || (attachments.length > 0 ? `Shared file: ${attachments[0].name}` : ""),
      attachments: attachments as any,
      is_pinned: false,
      reply_to_id: replyToId,
    } as any)
    .select(`
      *,
      user:profiles!classroom_messages_user_id_fkey(id, full_name, avatar_url, role)
    `)
    .single();

  if (error) {
    console.error("Post message error:", error);
    throw new Error(error.message);
  }

  let responseMsg: any = newMsg;
  if (attachments.length > 0 && newMsg) {
    const serviceClient = createServiceClient();
    const signedMap = await signClassroomStorageUrls(
      serviceClient,
      attachments.map((a) => a.url)
    );
    responseMsg = {
      ...(newMsg as Record<string, any>),
      attachments: attachments.map((att) => ({
        ...att,
        url: signedMap.get(att.url) ?? att.url,
      })),
    };
  }

  return { success: true, message: responseMsg };
}

export async function deleteClassroomMessage(
  messageId: string,
  companyId: string
) {
  const { userId, tenantRole, isSuperAdmin, isOwner, supabase } = await requireTenantMember(companyId);
  const isPrivileged = isSuperAdmin || isOwner || isTeachingRole(tenantRole);

  let query = supabase
    .from("classroom_messages")
    .delete()
    .eq("id", messageId)
    .eq("company_id", companyId);

  if (!isPrivileged) {
    query = query.eq("user_id", userId);
  }

  const { data: deleted, error } = await query.select("id");
  if (error) throw new Error(error.message);
  if (!deleted || deleted.length === 0) {
    throw new Error("Message not found or you do not have permission to delete it.");
  }

  return { success: true };
}

export async function togglePinClassroomMessage(
  messageId: string,
  companyId: string,
  isPinned: boolean
) {
  const { supabase } = await requireTenantTeacher(companyId);

  const { error } = await supabase
    .from("classroom_messages")
    .update({ is_pinned: isPinned } as any)
    .eq("id", messageId)
    .eq("company_id", companyId);

  if (error) throw new Error(error.message);

  return { success: true };
}

// Backward compatibility helpers
export async function getClassroomDiscussions(companyId: string) {
  const channels = await getClassroomChannels(companyId);
  if (channels.length === 0) return [];
  return getClassroomMessages(channels[0].id, companyId);
}

export async function postClassroomDiscussion(
  companyId: string,
  companySlug: string,
  content: string
) {
  const channels = await getClassroomChannels(companyId);
  if (channels.length === 0) throw new Error("No channels available.");

  const formData = new FormData();
  formData.append("companyId", companyId);
  formData.append("companySlug", companySlug);
  formData.append("channelId", channels[0].id);
  formData.append("content", content);

  return postClassroomMessage(formData);
}
