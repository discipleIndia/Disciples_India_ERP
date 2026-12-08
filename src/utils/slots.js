/**
 * Counselling slot rules (kept identical in google-apps-script/AllInOne_BoundWorkbook.gs, Settings > SLOT_TIMES).
 * One-hour slots, Sundays closed. 1 PM - 2 PM is the lunch break and is shown but can NOT be booked.
 */
export const SLOT_RANGES = [
  { start: '10:00', end: '11:00' },
  { start: '11:00', end: '12:00' },
  { start: '12:00', end: '13:00' },
  { start: '14:00', end: '15:00' },
  { start: '15:00', end: '16:00' },
  { start: '16:00', end: '17:00' },
  { start: '18:00', end: '19:00' },
  { start: '19:00', end: '20:00' },
];

export const LUNCH_BREAK = { start: '13:00', end: '14:00', label: '1:00 PM – 2:00 PM' };

export const SLOT_DEFAULTS = {
  slots: SLOT_RANGES,
  lunchStart: LUNCH_BREAK.start,
  lunchEnd: LUNCH_BREAK.end,
  capacity: 2,
  days: 7,
  lead: 30, // minutes of notice: today's slots must start at least this long from now
};

const toMin = (hhmm) => {
  const [h, m] = String(hhmm).split(':').map(Number);
  return h * 60 + (m || 0);
};
const pad = (n) => String(n).padStart(2, '0');
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** All slot start times of a day, lunch break removed. */
export function daySlotTimes(cfg = SLOT_DEFAULTS) {
  return cfg.slots
    .filter((s) => !(toMin(s.start) < toMin(cfg.lunchEnd) && toMin(s.end) > toMin(cfg.lunchStart)))
    .map((s) => s.start);
}

/**
 * @param booked  array of { date, time } already booked for this counsellor
 * @param now     Date used for "today" (past slots are hidden)
 */
export function buildSlotDays(cfg, booked, now = new Date()) {
  const config = { ...SLOT_DEFAULTS, ...cfg };
  const counts = {};
  (booked || []).forEach((b) => {
    const k = `${b.date}|${b.time}`;
    counts[k] = (counts[k] || 0) + 1;
  });
  const endOf = Object.fromEntries(config.slots.map((s) => [s.start, s.end]));
  const times = daySlotTimes(config);
  const days = [];
  for (let i = 0; days.length < config.days && i < config.days + 7; i += 1) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    if (d.getDay() === 0) continue; // Sunday closed
    const date = ymd(d);
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const slots = times
      .filter((t) => i > 0 || toMin(t) >= nowMin + (config.lead ?? 30))
      .map((time) => {
        const used = counts[`${date}|${time}`] || 0;
        return { time, end: endOf[time], booked: used, available: true }; // no capacity limit - students pick any time
      });
    if (slots.length) days.push({ date, slots });
  }
  return { config, days };
}

export function slotLabel(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  const ap = h >= 12 ? 'PM' : 'AM';
  return `${((h + 11) % 12) + 1}:${pad(m)} ${ap}`;
}

/** "10:00 AM – 11:00 AM" (end defaults to one hour after the start). */
export function slotRangeLabel(start, end) {
  const e = end || `${pad((toMin(start) + 60) / 60 | 0)}:${pad((toMin(start) + 60) % 60)}`;
  return `${slotLabel(start)} – ${slotLabel(e)}`;
}
