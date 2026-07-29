// Shared scheduling domain constants.
//
// The clinic day runs Monday 08:00 -> 17:00 in 15 minute increments, which is
// exactly 36 slots (indices 0..35).

export const RESOURCES = ['Doctor', 'NMT', 'Patient', 'Scan'];

export const SLOT_MINUTES = 15;
export const TOTAL_SLOTS = 36;
export const DAY_START_MINUTES = 8 * 60; // 08:00

// A step may declare no resource at all (a pure waiting GAP). Anything in this
// set consumes time on the pathway but never reserves a calendar cell.
export const NO_RESOURCE_VALUES = new Set(['', 'none', 'gap', 'null', 'undefined']);

export const DEFAULT_PATHWAY = [
  { name: 'Doctor 45m', resourceType: 'Doctor', durationMinutes: 45 },
  { name: 'NMT 30m', resourceType: 'NMT', durationMinutes: 30 },
  { name: 'GAP 60m', resourceType: 'Patient', durationMinutes: 60 },
  { name: 'Scan 60m', resourceType: 'Scan', durationMinutes: 60 },
  { name: 'Doctor 30m', resourceType: 'Doctor', durationMinutes: 30 },
];

/** Convert a slot index (0..35) into a 12 hour clock label, e.g. "08:00 AM". */
export function slotToTime(slotIndex) {
  const totalMinutes = DAY_START_MINUTES + slotIndex * SLOT_MINUTES;
  const hours24 = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const suffix = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${String(hours12).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${suffix}`;
}

/** True when the step reserves a real resource row on the calendar. */
export function resolveResource(resourceType) {
  if (resourceType === null || resourceType === undefined) return null;
  const trimmed = String(resourceType).trim();
  if (NO_RESOURCE_VALUES.has(trimmed.toLowerCase())) return null;
  const match = RESOURCES.find((r) => r.toLowerCase() === trimmed.toLowerCase());
  return match ?? null;
}
