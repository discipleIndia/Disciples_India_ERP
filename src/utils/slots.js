/**
 * Counselling slot rules (kept identical in google-apps-script/AllInOne_BoundWorkbook.gs).
 * Working hours 10:00 – 16:00, lunch break 13:00 – 14:00 excluded, 30-minute slots, Sundays closed.
 */
export const SLOT_DEFAULTS = {
  start: '10:00',
  end: '16:00',
  lunchStart: '13:00',
  lunchEnd: '14:00',
  minutes: 30,
  capacity: 2,
  days: 7,
  lead: 30, // minutes of notice: today's slots must start at least this long from now
};

const toMin = (hhmm) => {
  const [h, m] = String(hhmm).split(':').map(Number);
  return h * 60 + (m || 0);
};
const toHHMM = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
const pad = (n) => String(n).padStart(2, '0');
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** All slot start times of a day, lunch break removed. */
export function daySlotTimes(cfg = SLOT_DEFAULTS) {
  const out = [];
  for (let t = toMin(cfg.start); t + cfg.minutes <= toMin(cfg.end); t += cfg.minutes) {
    const overlapsLunch = t < toMin(cfg.lunchEnd) && t + cfg.minutes > toMin(cfg.lunchStart);
    if (!overlapsLunch) out.push(toHHMM(t));
  }
  return out;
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
        return { time, booked: used, available: true }; // no capacity limit - students pick any time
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
