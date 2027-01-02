import "server-only";
import type { MessageDraft, MessagePage, Message, ReportDraft, Reported, ReportedList, Room, RoomDraft, T } from "../contract";
import { must, type Db } from "../db";
import { ApiError, conflict, notAllowed, notFound } from "../errors";
import { iso } from "../shapes";
import { DEFAULT_CHANNELS } from "@/lib/classroom/default-channels";
import { getMe } from "../account/me";
import { requireGroup, requireStaff, tellPeople } from "../academy/members";
import { dropFiles, fileRefs, takeUpload } from "../work/storage";

/** The website's classroom_channels and classroom_messages. */
type Channel = { id: string; company_id: string; cohort_id: string | null; name: string; display_name: string; description: string | null; is_default: boolean | null; classroom_groups: { name: string } | null };
const CHANNEL = "id, company_id, cohort_id, name, display_name, description, is_default, classroom_groups(name)";
type Attached = { name?: string; url?: string; size?: number };
type Row = {
  id: string; user_id: string; content: string; attachments: Attached[] | null; reply_to_id: string | null; created_at: string;
  profiles: { full_name: string | null; avatar_url: string | null } | null;
};
const ROW = "id, user_id, content, attachments, reply_to_id, created_at, profiles!classroom_messages_user_id_fkey(full_name, avatar_url)";
const PAGE = 40;

/** Never part of an email: everyone in the room sees this. */
const nameOf = (full: string | null | undefined) => full?.trim() || "No name yet";
const attached = (a: Attached[] | null | undefined) => (Array.isArray(a) ? a : []);
/** The website puts "Shared file: x" where there are no words. */
const words = (content: string, files: Attached[]) => (files.length && content === `Shared file: ${files[0].name}` ? "" : content);

/** Where someone may read and write. Staff see every room of their academy, students their own groups' rooms. */
async function standing(db: Db, userId: string) {
  const [me, groups] = await Promise.all([getMe(db, userId), must(db.from("classroom_group_members").select("group_id").eq("profile_id", userId))]);
  const mine = new Set((groups ?? []).map((g) => g.group_id as string));
  const academies = new Map(me.memberships.map((m) => [m.academy.id, { name: m.academy.name, staff: m.role !== "student" }]));
  return { academies, open: (c: Channel) => { const a = academies.get(c.company_id); return !!a && (a.staff || !c.cohort_id || mine.has(c.cohort_id)); } };
}
type Standing = Awaited<ReturnType<typeof standing>>;

async function shapeRooms(db: Db, userId: string, s: Standing, channels: Channel[]): Promise<T<typeof Room>[]> {
  if (!channels.length) return [];
  const news = (await must(db.rpc("classroom_channel_news", { p_profile: userId, p_channels: channels.map((c) => c.id) }))) as {
    channel_id: string; unread: number; last_name: string | null; last_mine: boolean | null; last_text: string | null; last_attachments: Attached[] | null; last_at: string | null;
  }[];
  const by = new Map((news ?? []).map((n) => [n.channel_id, n]));
  return channels.map((c) => {
    const n = by.get(c.id), files = attached(n?.last_attachments);
    return {
      id: c.id, academyId: c.company_id, academy: s.academies.get(c.company_id)!.name, name: c.display_name, about: c.description,
      group: c.classroom_groups?.name ?? null, groupId: c.cohort_id, unread: n?.unread ?? 0,
      last: n?.last_at ? { by: nameOf(n.last_name), mine: !!n.last_mine, text: (words(n.last_text ?? "", files) || files[0]?.name || "").slice(0, 140), at: iso(n.last_at) } : null,
    };
  });
}

const channelsOf = async (db: Db, ids: string[]) => (await must(db.from("classroom_channels").select(CHANNEL).in("company_id", ids)
  .order("is_default", { ascending: false }).order("created_at").order("id").limit(300))) as unknown as Channel[];

export async function getRooms(db: Db, userId: string) {
  const s = await standing(db, userId), ids = [...s.academies.keys()];
  if (!ids.length) return { rooms: [] };
  let all = await channelsOf(db, ids);
  const bare = ids.filter((id) => !all.some((c) => c.company_id === id));
  if (bare.length) {
    await must(db.from("classroom_channels").insert(bare.flatMap((company_id) => DEFAULT_CHANNELS.map((d) => ({ ...d, company_id })))));
    all = await channelsOf(db, ids);
  }
  // Two people opening a new academy at once can each make the first rooms. The oldest set counts, as on the website.
  const seen = new Set<string>();
  const channels = all.filter((c) => {
    if (!s.open(c)) return false;
    const key = `${c.company_id}:${c.name}`;
    if (!c.is_default || c.cohort_id) return true;
    return !seen.has(key) && !!seen.add(key);
  });
  const place = (c: Channel) => (c.is_default ? DEFAULT_CHANNELS.findIndex((d) => d.name === c.name) + 1 || 99 : 100);
  channels.sort((a, b) => place(a) - place(b));
  return { rooms: await shapeRooms(db, userId, s, channels) };
}

/** A room someone may not enter looks the same as one that isn't there. */
async function enter(db: Db, userId: string, roomId: string) {
  const [channel, s] = await Promise.all([
    must(db.from("classroom_channels").select(CHANNEL).eq("id", roomId).maybeSingle()) as unknown as Promise<Channel | null>, standing(db, userId),
  ]);
  if (!channel || !s.open(channel)) throw notFound("That room");
  return { channel, s, staff: s.academies.get(channel.company_id)!.staff };
}

async function stampOf(db: Db, roomId: string) {
  const { data, count, error } = await db.from("classroom_messages").select("id", { count: "exact" }).eq("channel_id", roomId)
    .order("created_at", { ascending: false }).order("id", { ascending: false }).limit(1);
  if (error) throw new Error(error.message);
  return `${count ?? 0}.${data?.[0]?.id ?? ""}`;
}
export async function checkRoom(db: Db, userId: string, roomId: string) {
  await enter(db, userId, roomId);
  return { stamp: await stampOf(db, roomId) };
}

async function shape(db: Db, userId: string, channel: Channel, staff: boolean, rows: Row[]): Promise<T<typeof Message>[]> {
  const files = rows.flatMap((r) => attached(r.attachments)), toFile = (a: Attached) => ({ url: a.url ?? null, name: a.name ?? null, size: a.size ?? 0 });
  const replies = [...new Set(rows.flatMap((r) => r.reply_to_id ?? []))], people = [...new Set(rows.map((r) => r.user_id))];
  const [ref, said, members, academy, blocks] = await Promise.all([
    fileRefs(db, files.map(toFile)),
    replies.length ? (must(db.from("classroom_messages").select(ROW).eq("channel_id", channel.id).in("id", replies)) as unknown as Promise<Row[]>) : [],
    people.length ? must(db.from("company_members").select("profile_id, role").eq("company_id", channel.company_id).eq("status", "active").in("profile_id", people)) : [],
    must(db.from("companies").select("admin_id").eq("id", channel.company_id).single()),
    must(db.from("blocked_people").select("blocked_id").eq("blocker_id", userId)),
  ]);
  const hidden = new Set((blocks ?? []).map((b) => b.blocked_id as string));
  const teaches = new Set([academy!.admin_id as string, ...(members ?? []).filter((m) => m.role !== "learner").map((m) => m.profile_id as string)]);
  const before = new Map((said ?? []).map((r) => [r.id, r]));
  return rows.map((r) => {
    const at = attached(r.attachments), reply = r.reply_to_id ? before.get(r.reply_to_id) : null, mine = r.user_id === userId;
    const blocked = hidden.has(r.user_id);
    const quoted = reply && !hidden.has(reply.user_id) ? reply : null;
    return {
      blocked,
      id: r.id, by: { id: r.user_id, name: nameOf(r.profiles?.full_name), avatarUrl: r.profiles?.avatar_url ?? null, staff: teaches.has(r.user_id) },
      mine, canRemove: mine || staff, text: blocked ? "" : words(r.content, at), files: blocked ? [] : at.flatMap((a) => ref(toFile(a)) ?? []), at: iso(r.created_at),
      replyTo: quoted && !blocked ? { id: quoted.id, by: nameOf(quoted.profiles?.full_name), text: (words(quoted.content, attached(quoted.attachments)) || attached(quoted.attachments)[0]?.name || "").slice(0, 140) } : null,
    };
  });
}

export async function openRoom(db: Db, userId: string, roomId: string, before?: string): Promise<T<typeof MessagePage>> {
  const { channel, s, staff } = await enter(db, userId, roomId);
  // Taken first: something said while this runs then counts as new.
  const stamp = await stampOf(db, roomId);
  let q = db.from("classroom_messages").select(ROW).eq("channel_id", roomId).order("created_at", { ascending: false }).order("id", { ascending: false }).limit(PAGE + 1);
  if (before) {
    if (!/^[0-9a-f-]{36}$/i.test(before)) throw new ApiError(400, "bad_request", "That request couldn't be read.");
    const from = await must(db.from("classroom_messages").select("created_at").eq("id", before).eq("channel_id", roomId).maybeSingle());
    // It was removed a moment ago. The app gets the newest again, and carries on from there.
    if (!from) throw conflict("gone", "That message was removed. Go back to the newest ones.");
    q = q.or(`created_at.lt."${from.created_at}",and(created_at.eq."${from.created_at}",id.lt.${before})`);
  }
  const rows = (await must(q)) as unknown as Row[];
  const [room, messages] = await Promise.all([shapeRooms(db, userId, s, [channel]), shape(db, userId, channel, staff, rows.slice(0, PAGE).reverse())]);
  return { room: room[0], messages, more: rows.length > PAGE, stamp };
}

export async function sendMessage(db: Db, userId: string, roomId: string, d: T<typeof MessageDraft>) {
  const { channel, staff } = await enter(db, userId, roomId);
  if (!d.text && !d.uploads.length) throw new ApiError(400, "empty", "Write something first.");
  const sizes = await Promise.all(d.uploads.map((u) => takeUpload(db, userId, channel.company_id, "message", u)));
  // Removed while they were answering it: what they wrote still matters.
  const to = d.replyTo ? await must(db.from("classroom_messages").select("id, user_id").eq("id", d.replyTo).eq("channel_id", roomId).maybeSingle()) : null;
  const row = (await must(db.from("classroom_messages").insert({
    channel_id: roomId, company_id: channel.company_id, user_id: userId, content: d.text || `Shared file: ${d.uploads[0].name}`,
    attachments: d.uploads.map((u, i) => ({ name: u.name, url: u.path, size: sizes[i] })), reply_to_id: to?.id ?? null,
  }).select(ROW).single())) as unknown as Row;
  const [message] = await shape(db, userId, channel, staff, [row]);
  if (to && to.user_id !== userId) {
    const slug = (await must(db.from("companies").select("slug").eq("id", channel.company_id).single()))!.slug;
    await tellPeople(db, [to.user_id], { type: "message", title: `${message.by.name} replied to you`, body: (message.text || message.files[0]?.name || "").slice(0, 140),
      data: { channel_id: roomId, company_id: channel.company_id, company_slug: slug, url: `/academy/${slug}/classroom` } });
  }
  return message;
}

export async function readRoom(db: Db, userId: string, roomId: string, messageId: string) {
  const { channel } = await enter(db, userId, roomId);
  const m = await must(db.from("classroom_messages").select("created_at").eq("id", messageId).eq("channel_id", roomId).maybeSingle());
  if (!m) return { ok: true };
  const mine = { channel_id: roomId, profile_id: userId };
  await must(db.from("classroom_channel_reads").upsert({ ...mine, company_id: channel.company_id, read_at: m.created_at }, { onConflict: "channel_id,profile_id", ignoreDuplicates: true }));
  // Only ever forward: a second device may be further on.
  await must(db.from("classroom_channel_reads").update({ read_at: m.created_at }).match(mine).lt("read_at", m.created_at));
  return { ok: true };
}

export async function removeMessage(db: Db, userId: string, messageId: string) {
  const m = await must(db.from("classroom_messages").select("id, channel_id, user_id, attachments").eq("id", messageId).maybeSingle());
  if (!m) throw notFound("That message");
  const { staff } = await enter(db, userId, m.channel_id);
  if (m.user_id !== userId && !staff) throw new ApiError(403, "not_allowed", "You can only remove your own messages.");
  await must(db.from("classroom_messages").delete().eq("id", messageId));
  await dropFiles(db, attached(m.attachments as Attached[]).map((a) => a.url));
  return { ok: true };
}

async function save(db: Db, userId: string, academyId: string, d: T<typeof RoomDraft>, roomId?: string) {
  await requireStaff(academyId, userId);
  await requireGroup(db, academyId, d.groupId);
  const others = (await channelsOf(db, [academyId])).filter((c) => c.id !== roomId);
  if (others.some((c) => c.display_name.trim().toLowerCase() === d.name.toLowerCase() && c.cohort_id === d.groupId)) throw conflict("same_name", "There is already a room with that name.");
  const row = { display_name: d.name, description: d.about || null, cohort_id: d.groupId };
  // The short name is only for the website, and must differ for each group.
  const short = `${d.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "room"}-${Date.now().toString(36)}`;
  const saved = await must(roomId ? db.from("classroom_channels").update(row).eq("id", roomId).select("id").single()
    : db.from("classroom_channels").insert({ ...row, company_id: academyId, name: short, icon: "hash", is_default: false, created_by: userId }).select("id").single());
  const { channel, s } = await enter(db, userId, saved!.id);
  return (await shapeRooms(db, userId, s, [channel]))[0];
}
export const addRoom = (db: Db, userId: string, academyId: string, d: T<typeof RoomDraft>) => save(db, userId, academyId, d);
export async function changeRoom(db: Db, userId: string, roomId: string, d: T<typeof RoomDraft>) {
  const { channel } = await enter(db, userId, roomId);
  return save(db, userId, channel.company_id, d, roomId);
}

/** The message, its room and this person's standing there. */
async function messageIn(db: Db, userId: string, messageId: string) {
  const m = await must(db.from("classroom_messages").select("id, channel_id, user_id").eq("id", messageId).maybeSingle());
  if (!m) throw notFound("That message");
  const at = await enter(db, userId, m.channel_id);
  return { message: m as { id: string; channel_id: string; user_id: string }, ...at };
}

export async function reportMessage(db: Db, userId: string, messageId: string, d: T<typeof ReportDraft>) {
  const { message, channel } = await messageIn(db, userId, messageId);
  if (message.user_id === userId) throw new ApiError(400, "bad_request", "That's your own message. You can remove it.");
  const before = await must(db.from("message_reports").select("message_id").eq("message_id", messageId).limit(1));
  await must(db.from("message_reports").upsert(
    { message_id: messageId, reporter_id: userId, company_id: channel.company_id, reason: d.reason || null },
    { onConflict: "message_id,reporter_id", ignoreDuplicates: true },
  ));
  // Staff hear about a message once, however many report it.
  if (!before?.length) {
    const [company, staff] = await Promise.all([
      must(db.from("companies").select("slug, admin_id").eq("id", channel.company_id).single()),
      must(db.from("company_members").select("profile_id").eq("company_id", channel.company_id).eq("status", "active").neq("role", "learner")),
    ]);
    const people = [...new Set([company!.admin_id as string, ...(staff ?? []).map((m) => m.profile_id as string)])].filter((p) => p && p !== userId && p !== message.user_id);
    await tellPeople(db, people, { type: "message", title: "A message was reported", body: `In ${channel.display_name}. Open Academy in the app to look at it.`,
      data: { channel_id: channel.id, company_id: channel.company_id, company_slug: company!.slug, url: `/academy/${company!.slug}/classroom` } });
  }
  return { ok: true };
}

export async function getReports(db: Db, userId: string, academyId: string): Promise<T<typeof ReportedList>> {
  await requireStaff(academyId, userId);
  const rows = (await must(db.from("message_reports")
    .select("message_id, reason, created_at, profiles!message_reports_reporter_id_fkey(full_name), classroom_messages!inner(content, attachments, created_at, channel_id, classroom_channels!inner(display_name), profiles!classroom_messages_user_id_fkey(full_name))")
    .eq("company_id", academyId).is("dismissed_at", null).order("created_at", { ascending: false }).limit(200))) as unknown as {
    message_id: string; reason: string | null; profiles: { full_name: string | null } | null;
    classroom_messages: { content: string; attachments: Attached[] | null; created_at: string; channel_id: string; classroom_channels: { display_name: string }; profiles: { full_name: string | null } | null };
  }[];
  const by = new Map<string, T<typeof Reported>>();
  for (const r of rows ?? []) {
    const m = r.classroom_messages, files = attached(m.attachments);
    const one = by.get(r.message_id) ?? {
      messageId: r.message_id, roomId: m.channel_id, room: m.classroom_channels.display_name, by: nameOf(m.profiles?.full_name),
      text: words(m.content, files) || files[0]?.name || "", reporters: [], reasons: [], at: iso(m.created_at),
    };
    one.reporters.push(nameOf(r.profiles?.full_name));
    if (r.reason) one.reasons.push(r.reason);
    by.set(r.message_id, one);
  }
  return { messages: [...by.values()] };
}

export async function dismissReport(db: Db, userId: string, messageId: string) {
  const { channel, staff } = await messageIn(db, userId, messageId);
  if (!staff) throw notAllowed("Only the academy's staff can do that.");
  await must(db.from("message_reports").update({ dismissed_at: new Date().toISOString() }).eq("message_id", messageId).eq("company_id", channel.company_id));
  return { ok: true };
}

export async function blockPerson(db: Db, userId: string, personId: string) {
  if (personId === userId) throw new ApiError(400, "bad_request", "You can't block yourself.");
  const me = await getMe(db, userId);
  const theirs = await must(db.from("company_members").select("company_id").eq("profile_id", personId).in("company_id", me.memberships.map((m) => m.academy.id)));
  const owned = await must(db.from("companies").select("id").eq("admin_id", personId).in("id", me.memberships.map((m) => m.academy.id)));
  const shared = theirs?.[0]?.company_id ?? owned?.[0]?.id;
  if (!shared) throw notFound("That person");
  await must(db.from("blocked_people").upsert({ blocker_id: userId, blocked_id: personId, company_id: shared }, { onConflict: "blocker_id,blocked_id", ignoreDuplicates: true }));
  return { ok: true };
}

export async function unblockPerson(db: Db, userId: string, personId: string) {
  await must(db.from("blocked_people").delete().eq("blocker_id", userId).eq("blocked_id", personId));
  return { ok: true };
}
