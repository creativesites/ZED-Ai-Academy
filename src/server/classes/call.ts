import "server-only";
import { AccessToken, DataPacket_Kind, RoomServiceClient, TrackSource } from "livekit-server-sdk";

/**
 * The sound and pictures of a live class, on LiveKit. The class itself is in our database and works without this.
 * Small groups each get a room of their own. Only this file knows LiveKit.
 */
function settings() {
  const { LIVEKIT_URL: url, LIVEKIT_API_KEY: key, LIVEKIT_API_SECRET: secret } = process.env;
  return url && key && secret ? { url, key, secret } : null;
}
const rooms = () => {
  const s = settings();
  return s && new RoomServiceClient(s.url.replace(/^ws/, "http"), s.key, s.secret, { requestTimeout: 5 });
};
export const roomName = (classId: string, table: number | null) => (table === null ? classId : `${classId}-${table}`);

type Voice = { teaching: boolean; mayTalk: boolean };
const rights = ({ teaching, mayTalk }: Voice) => ({
  canSubscribe: true, canPublish: teaching || mayTalk, canPublishData: false,
  canPublishSources: teaching
    ? [TrackSource.MICROPHONE, TrackSource.CAMERA, TrackSource.SCREEN_SHARE, TrackSource.SCREEN_SHARE_AUDIO]
    : [TrackSource.MICROPHONE, TrackSource.CAMERA],
});

/** Lasts long enough to connect. LiveKit renews it by itself for as long as the person stays. */
export async function callPass(room: string, person: { id: string; name: string }, voice: Voice) {
  const s = settings();
  if (!s) return { url: null, token: null, room };
  const token = new AccessToken(s.key, s.secret, { identity: person.id, name: person.name, ttl: "10m" });
  token.addGrant({ roomJoin: true, room, ...rights(voice) });
  return { url: s.url, token: await token.toJwt(), room };
}

/** The call is never allowed to break the class, so problems here are logged and dropped. */
async function quietly(work: Promise<unknown>[]) {
  for (const r of await Promise.allSettled(work)) {
    // A room only exists while someone is in it. For one that doesn't, LiveKit says "no response from servers".
    if (r.status === "rejected" && !/not.?found|does not exist|no response from servers/i.test(String(r.reason))) console.error("[live] call server", String(r.reason));
  }
}

const NEWS = new TextEncoder().encode("news");
/** Tells the apps in these rooms to look at the class again. `to` limits it to some people. */
export async function tell(names: string[], to?: string[]) {
  const service = rooms();
  if (service) await quietly(names.map((n) => service.sendData(n, NEWS, DataPacket_Kind.RELIABLE, { topic: "class", ...(to && { destinationIdentities: to }) })));
}

/** Gives and takes away the right to speak. Taking it away also stops their sound at once. */
export async function setVoices(room: string, voiceOf: (personId: string) => Voice) {
  const service = rooms();
  if (!service) return;
  await quietly([(async () => {
    const people = await service.listParticipants(room);
    await quietly(people.map((p) => service.updateParticipant(room, p.identity, { permission: rights(voiceOf(p.identity)) })));
  })()]);
}

export async function closeCall(names: string[]) {
  const service = rooms();
  if (service) await quietly(names.map((n) => service.deleteRoom(n)));
}
