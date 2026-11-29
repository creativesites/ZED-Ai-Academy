export const DEFAULT_TIMEZONE = "Africa/Lusaka";

export const ISO_WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export const ISO_WEEKDAYS_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export function safeTimezone(tz?: string | null): string {
  const candidate = (tz || DEFAULT_TIMEZONE).trim();
  try {
    new Intl.DateTimeFormat("en", { timeZone: candidate });
    return candidate;
  } catch {
    return DEFAULT_TIMEZONE;
  }
}

/**
 * Returns YYYY-MM-DD in the specified IANA timezone (default Africa/Lusaka).
 * Prevents off-by-one UTC date bugs between 00:00 and 02:00 CAT.
 */
export function todayIsoInTimezone(timeZone?: string | null, date: Date = new Date()): string {
  const tz = safeTimezone(timeZone);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

/**
 * Returns ISO weekday (1 = Monday .. 7 = Sunday) in the given timezone.
 */
export function getIsoWeekdayInTimezone(timeZone?: string | null, date: Date = new Date()): number {
  const iso = todayIsoInTimezone(timeZone, date);
  const [y, m, d] = iso.split("-").map(Number);
  const utcDay = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return utcDay === 0 ? 7 : utcDay;
}

export function formatDateTimeInTimezone(
  isoString: string,
  timeZone?: string | null,
  options?: Intl.DateTimeFormatOptions
): string {
  const tz = safeTimezone(timeZone);
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat("en-ZM", {
    timeZone: tz,
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    ...options,
  }).format(date);
}

export function formatTimeInTimezone(isoString: string, timeZone?: string | null): string {
  const tz = safeTimezone(timeZone);
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat("en-ZM", {
    timeZone: tz,
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
