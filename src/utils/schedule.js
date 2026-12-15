const DAY_NAMES_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MS_PER_MINUTE = 6e4;
const MS_PER_HOUR = 36e5;
const MS_PER_DAY = 864e5;
function pad2(n) {
  return String(Math.max(0, Math.floor(n))).padStart(2, "0");
}
function formatCountdownParts(totalMs) {
  const clamped = Math.max(0, Math.floor(totalMs));
  const days = Math.floor(clamped / MS_PER_DAY);
  const hours = Math.floor(clamped % MS_PER_DAY / MS_PER_HOUR);
  const minutes = Math.floor(clamped % MS_PER_HOUR / MS_PER_MINUTE);
  const seconds = Math.floor(clamped % MS_PER_MINUTE / 1e3);
  const formatted = days > 0 ? `${days}d ${pad2(hours)}h ${pad2(minutes)}m ${pad2(seconds)}s` : `${pad2(hours)}h ${pad2(minutes)}m ${pad2(seconds)}s`;
  const shortFormatted = days > 0 ? `${days}d ${pad2(hours)}h ${pad2(minutes)}m` : `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
  return {
    totalMs: clamped,
    days,
    hours,
    minutes,
    seconds,
    formatted,
    shortFormatted
  };
}
function getNextDailyPickCountdown(now = /* @__PURE__ */ new Date()) {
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
function getNextBroadcastUtcMs(slot, now = /* @__PURE__ */ new Date()) {
  const validDays = slot.days.length > 0 ? Array.from(new Set(slot.days.filter((d) => d >= 0 && d <= 6))).sort((a, b) => a - b) : [0, 1, 2, 3, 4, 5, 6];
  const [rawH, rawM] = slot.time24.split(":").map((n) => Number.parseInt(n, 10));
  const hour = Number.isFinite(rawH) ? Math.max(0, Math.min(23, rawH)) : 20;
  const minute = Number.isFinite(rawM) ? Math.max(0, Math.min(59, rawM)) : 0;
  const offsetMs = slot.utcOffsetMinutes * MS_PER_MINUTE;
  const nowUtcMs = now.getTime();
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
function getNextBroadcastCountdown(slot, now = /* @__PURE__ */ new Date()) {
  const nextUtcMs = getNextBroadcastUtcMs(slot, now);
  return formatCountdownParts(nextUtcMs - now.getTime());
}
function formatBroadcastDaysAndTime(slot) {
  const days = Array.from(new Set(slot.days.filter((d) => d >= 0 && d <= 6))).sort(
    (a, b) => a - b
  );
  let dayLabel = "Daily";
  if (days.length > 0 && days.length < 7) {
    if (days.length === 5 && days[0] === 1 && days[4] === 5) {
      dayLabel = "Mon\u2013Fri";
    } else {
      dayLabel = days.map((d) => DAY_NAMES_SHORT[d]).join(", ");
    }
  }
  return `${dayLabel} \xB7 ${slot.time24} ${slot.tzLabel}`;
}
function formatViewerLocalSlot(slot, now = /* @__PURE__ */ new Date()) {
  const nextUtc = new Date(getNextBroadcastUtcMs(slot, now));
  return nextUtc.toLocaleString("en-US", {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit"
  });
}
function getNextUpcomingDrama(dramas, now = /* @__PURE__ */ new Date()) {
  if (dramas.length === 0) return null;
  let soonest = null;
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
    countdown: formatCountdownParts(soonest.nextUtcMs - now.getTime())
  };
}
export {
  formatBroadcastDaysAndTime,
  formatCountdownParts,
  formatViewerLocalSlot,
  getNextBroadcastCountdown,
  getNextBroadcastUtcMs,
  getNextDailyPickCountdown,
  getNextUpcomingDrama
};
