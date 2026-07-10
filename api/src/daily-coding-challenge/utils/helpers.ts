import { getTimezoneOffset } from 'date-fns-tz';

/**
 * @returns Now US Central time.
 */
export function getNowUsCentral() {
  const offset = getTimezoneOffset('America/Chicago', new Date());
  return new Date(Date.now() + offset);
}

/**
 * Returns a Date object set to UTC midnight of the given date.
 * @param date - Date Object.
 * @returns UTC midnight of the given date.
 */
export function getUtcMidnight(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
}

/**
 * Parses a date string in the format "YYYY-MM-DD" and returns a Date object set to UTC midnight.
 * Returns null if the input is not in the correct format.
 * @param dateStr - Date string in "YYYY-MM-DD" format.
 * @returns Date object set to UTC midnight or null if invalid.
 */
export function dateStringToUtcMidnight(dateStr: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return null;
  }

  const [year, month, day] = dateStr.split('-').map(Number) as [
    number,
    number,
    number
  ];

  return new Date(Date.UTC(year, month - 1, day));
}

// A single year of challenges from 2025-08-11 - 2026-08-10 was created.
const CYCLE_START_MONTH = 8; // August
const CYCLE_START_DAY = 11;
const EARLY_CYCLE_YEAR = 2025; // Aug 11 - Dec 31 portion of the source range
const LATE_CYCLE_YEAR = 2026; // Jan 1 - Aug 10 portion of the source range

/**
 * Maps any UTC-midnight date to the equivalent date within the real
 * challenge range (2025-08-11 - 2026-08-10), matching on month/day.
 * @param date - UTC-midnight date.
 * @returns UTC-midnight date within the source challenge range.
 */
export function getSourceDate(date: Date): Date {
  const month = date.getUTCMonth() + 1;
  let day = date.getUTCDate();

  // Feb 29 doesn't exist in the source range (2026 is not a leap year).
  // So we show the Feb 28 challenge for Feb 29 requests.
  if (month === 2 && day === 29) {
    day = 28;
  }

  const isOnOrAfterCycleStart =
    month > CYCLE_START_MONTH ||
    (month === CYCLE_START_MONTH && day >= CYCLE_START_DAY);

  const sourceYear = isOnOrAfterCycleStart ? EARLY_CYCLE_YEAR : LATE_CYCLE_YEAR;

  return new Date(Date.UTC(sourceYear, month - 1, day));
}

// The first day a daily coding challenge ever existed - nothing loops before this.
export const FIRST_CHALLENGE_DATE = new Date(
  Date.UTC(EARLY_CYCLE_YEAR, CYCLE_START_MONTH - 1, CYCLE_START_DAY)
);

const MS_PER_DAY = 24 * 60 * 60 * 1000;
export interface ChallengeMeta {
  id: string;
  challengeNumber: number;
  date: Date;
  title: string;
}

export interface ExtendedChallengeMeta extends ChallengeMeta {
  originalReleaseDate: Date;
}

/**
 * Builds one entry per calendar day between rangeStart and rangeEnd inclusive,
 * reusing each day's challenge from the source date, in descending date order.
 * @param rangeStart - UTC-midnight start of the range.
 * @param rangeEnd - UTC-midnight end of the range.
 * @param sourceChallenges - The real challenges to loop over.
 * @returns Challenge entries, one per matched day, newest first.
 */
export function getChallengesInRange(
  rangeStart: Date,
  rangeEnd: Date,
  sourceChallenges: ChallengeMeta[]
): ExtendedChallengeMeta[] {
  if (rangeStart > rangeEnd) {
    return [];
  }

  const bySourceDate = new Map(
    sourceChallenges.map(challenge => [challenge.date.getTime(), challenge])
  );

  const challenges: ExtendedChallengeMeta[] = [];

  for (
    let day = rangeEnd;
    day >= rangeStart;
    day = new Date(day.getTime() - MS_PER_DAY)
  ) {
    const sourceChallenge = bySourceDate.get(getSourceDate(day).getTime());
    if (sourceChallenge) {
      challenges.push({
        ...sourceChallenge,
        date: day,
        originalReleaseDate: sourceChallenge.date
      });
    }
  }

  return challenges;
}
