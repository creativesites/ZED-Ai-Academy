/**
 * Generates an RFC 5545 .ics calendar attachment string for emails.
 */
export function buildBookingIcsContent(params: {
  uid: string;
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  joinUrl: string;
}): string {
  const formatIcsDate = (iso: string) =>
    new Date(iso).toISOString().replace(/-|:|\.\d\d\d/g, "");
  const escape = (val: string) =>
    val.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CreativeSites//CS Learn Live Sessions//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${params.uid}@learn.creativesites.site`,
    `DTSTAMP:${formatIcsDate(new Date().toISOString())}`,
    `DTSTART:${formatIcsDate(params.startsAt)}`,
    `DTEND:${formatIcsDate(params.endsAt)}`,
    `SUMMARY:${escape(params.title)}`,
    `DESCRIPTION:${escape(params.description + "\n\nJoin: " + params.joinUrl)}`,
    `LOCATION:${escape(params.joinUrl)}`,
    "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}
