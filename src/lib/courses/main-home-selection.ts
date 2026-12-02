/**
 * Fair-share selection of courses for the CS Learn main homepage.
 *
 * Studios flag courses with `courses.show_on_main_home`. The homepage has a fixed
 * number of slots (12). Rules (docs/LAUNCH_PLAN.md §5.2):
 *  1. The flagship academy first takes up to `flagshipMin` of its flagged courses.
 *  2. Remaining slots are filled round-robin across academies (flagship included),
 *     one course per academy per round, until slots run out or candidates do.
 *  3. Within an academy, the most recently flagged course goes first. Within a round,
 *     academies are visited by their newest remaining course, most recent first.
 * Nothing is unflagged: courses that don't fit still appear on `/courses`.
 */

export interface MainHomeCandidate {
  id: string;
  companyId: string;
  /** ISO timestamp the course was flagged (falls back to updated_at). */
  flaggedAt: string;
}

export interface MainHomeSelectionOptions {
  slots?: number;
  flagshipCompanyId?: string | null;
  flagshipMin?: number;
}

export const MAIN_HOME_SLOTS = 12;
export const MAIN_HOME_FLAGSHIP_MIN = 2;

function byNewest<T extends { flaggedAt: string }>(a: T, b: T): number {
  return Date.parse(b.flaggedAt) - Date.parse(a.flaggedAt);
}

export function selectMainHomeCourses<T extends MainHomeCandidate>(
  candidates: readonly T[],
  {
    slots = MAIN_HOME_SLOTS,
    flagshipCompanyId = null,
    flagshipMin = MAIN_HOME_FLAGSHIP_MIN,
  }: MainHomeSelectionOptions = {}
): T[] {
  if (slots <= 0 || candidates.length === 0) return [];

  // Queue per academy, newest first. Dedupe by id defensively.
  const seen = new Set<string>();
  const queues = new Map<string, T[]>();
  for (const c of [...candidates].sort(byNewest)) {
    if (seen.has(c.id)) continue;
    seen.add(c.id);
    const q = queues.get(c.companyId) ?? [];
    q.push(c);
    queues.set(c.companyId, q);
  }

  const picked: T[] = [];

  // 1. Guaranteed flagship slots.
  if (flagshipCompanyId) {
    const q = queues.get(flagshipCompanyId);
    const take = Math.min(flagshipMin, slots, q?.length ?? 0);
    for (let i = 0; i < take; i++) picked.push(q!.shift()!);
  }

  // 2. Round-robin. Each round gives every academy with courses left one slot,
  //    except that the flagship's guaranteed picks count as its share of the first rounds.
  let flagshipCredit = picked.length;
  while (picked.length < slots) {
    const round = [...queues.entries()]
      .filter(([, q]) => q.length > 0)
      .sort(([, a], [, b]) => byNewest(a[0], b[0]));
    if (round.length === 0) break;

    let progressed = false;
    for (const [companyId, q] of round) {
      if (picked.length >= slots) break;
      if (companyId === flagshipCompanyId && flagshipCredit > 0) {
        flagshipCredit--;
        continue;
      }
      picked.push(q.shift()!);
      progressed = true;
    }
    if (!progressed && flagshipCredit === 0) break;
  }

  return picked;
}
