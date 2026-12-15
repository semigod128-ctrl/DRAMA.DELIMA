import type { BroadcastSlot, CountdownParts, Drama } from '../types/drama';

const DAY_NAMES_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

/**
 * Breaks a millisecond duration into human-friendly countdown components.
 */
export function formatCountdownParts(totalMs: number): CountdownParts {
  const clamped = Math.max(0, Math.floor(totalMs));
  const days = Math.floor(clamped / MS_PER_DAY);
  const hours = Math.floor((clamped % MS_PER_DAY) / MS_PER_HOUR);
  const minutes = Math.floor((clamped % MS_PER_HOUR) / MS_PER_MINUTE);
  const seconds = Math.floor((clamped % MS_PER_MINUTE) / 1000);

  const formatted =
    days > 0
      ? `${days}d ${pad2(hours)}h ${pad2(minutes)}m ${pad2(seconds)}s`
      : `${pad2(hours)}h ${pad2(minutes)}m ${pad2(seconds)}s`;

  const shortFormatted =
    days > 0 ? `${days}d ${pad2(hours)}h ${pad2(minutes)}m` : `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;

  return {
    totalMs: clamped,
    days,
    hours,
    minutes,
    seconds,
    formatted,
    shortFormatted,
  };
}

/**
 * Computes the milliseconds remaining until the next local midnight (Daily Pick rotation).
 */
export function getNextDailyPickCountdown(now: Date = new Date()): CountdownParts {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0
  );
  return formatCountdownParts(nextMidnight.getTime() - now.getTime());
}

/**
 * Computes the next upcoming UTC timestamp for a drama's regional broadcast/dub-drop slot.
 * Uses explicit UTC offset arithmetic for deterministic behavior across all devices and tests.
 */
export function getNextBroadcastUtcMs(slot: BroadcastSlot, now: Date = new Date()): number {
  const validDays =
    slot.days.length > 0
      ? Array.from(new Set(slot.days.filter((d) => d >= 0 && d <= 6))).sort((a, b) => a - b)
      : [0, 1, 2, 3, 4, 5, 6];

  const [rawH, rawM] = slot.time24.split(':').map((n) => Number.parseInt(n, 10));
  const hour = Number.isFinite(rawH) ? Math.max(0, Math.min(23, rawH)) : 20;
  const minute = Number.isFinite(rawM) ? Math.max(0, Math.min(59, rawM)) : 0;

  const offsetMs = slot.utcOffsetMinutes * MS_PER_MINUTE;
  const nowUtcMs = now.getTime();
  // Shift "now" into the broadcast's local wall-clock timeline
  const localNow = new Date(nowUtcMs + offsetMs);

  let bestUtcMs = Number.POSITIVE_INFINITY;

  for (let addDays = 0; addDays <= 7; addDays++) {
    const candidateLocal = new Date(
      Date.UTC(
        localNow.getUTCFullYear(),
        localNow.getUTCMonth(),
        localNow.getUTCDate() + addDays,
        hour,
        minute,
        0,
        0
      )
    );
    const candidateDayOfWeek = candidateLocal.getUTCDay();
    if (!validDays.includes(candidateDayOfWeek)) continue;

    const candidateUtcMs = candidateLocal.getTime() - offsetMs;
    if (candidateUtcMs > nowUtcMs && candidateUtcMs < bestUtcMs) {
      bestUtcMs = candidateUtcMs;
      break;
    }
  }

  return Number.isFinite(bestUtcMs) ? bestUtcMs : nowUtcMs + MS_PER_DAY;
}

/**
 * Computes countdown parts until the next airing / dub-drop window for a broadcast slot.
 */
export function getNextBroadcastCountdown(
  slot: BroadcastSlot,
  now: Date = new Date()
): CountdownParts {
  const nextUtcMs = getNextBroadcastUtcMs(slot, now);
  return formatCountdownParts(nextUtcMs - now.getTime());
}

/**
 * Formats a concise human schedule label like "Wed · 20:00 TRT" or "Daily · 21:00 AST".
 */
export function formatBroadcastDaysAndTime(slot: BroadcastSlot): string {
  const days = Array.from(new Set(slot.days.filter((d) => d >= 0 && d <= 6))).sort(
    (a, b) => a - b
  );
  let dayLabel = 'Daily';
  if (days.length > 0 && days.length < 7) {
    if (days.length === 5 && days[0] === 1 && days[4] === 5) {
      dayLabel = 'Mon–Fri';
    } else {
      dayLabel = days.map((d) => DAY_NAMES_SHORT[d]).join(', ');
    }
  }
  return `${dayLabel} · ${slot.time24} ${slot.tzLabel}`;
}

/**
 * Formats the next airing time in the viewer's own local timezone (e.g., "Wed, 10:00 AM").
 */
export function formatViewerLocalSlot(slot: BroadcastSlot, now: Date = new Date()): string {
  const nextUtc = new Date(getNextBroadcastUtcMs(slot, now));
  return nextUtc.toLocaleString('en-US', {
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/**
 * Finds the next soonest airing / dub-drop drama from a list.
 */
export function getNextUpcomingDrama(
  dramas: readonly Drama[],
  now: Date = new Date()
): { drama: Drama; countdown: CountdownParts; nextUtcMs: number } | null {
  if (dramas.length === 0) return null;
  let soonest: { drama: Drama; nextUtcMs: number } | null = null;
  for (const drama of dramas) {
    const nextUtcMs = getNextBroadcastUtcMs(drama.broadcastSlot, now);
    if (!soonest || nextUtcMs < soonest.nextUtcMs) {
      soonest = { drama, nextUtcMs };
    }
  }
  if (!soonest) return null;
  return {
    drama: soonest.drama,
    nextUtcMs: soonest.nextUtcMs,
    countdown: formatCountdownParts(soonest.nextUtcMs - now.getTime()),
  };
}
