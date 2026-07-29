// The scheduling engine.
//
// The calendar is a 2D matrix keyed by resource name, each holding 36 slot
// values: 0 = free, 1 = occupied (manual block or an existing booking).
//
//   { Doctor: [0,0,1,...], NMT: [...], Patient: [...], Scan: [...] }

import {
  RESOURCES,
  SLOT_MINUTES,
  TOTAL_SLOTS,
  slotToTime,
  resolveResource,
} from './constants.js';

export class ValidationError extends Error {}

export function createEmptyCalendar() {
  return Object.fromEntries(RESOURCES.map((r) => [r, new Array(TOTAL_SLOTS).fill(0)]));
}

export function cloneCalendar(calendar) {
  return Object.fromEntries(RESOURCES.map((r) => [r, [...calendar[r]]]));
}

/**
 * Coerce arbitrary client input into a well formed 36 x 4 matrix of 0/1.
 * Missing resources and short/long rows are healed rather than rejected so a
 * stale client can never wedge the API.
 */
export function normalizeCalendar(input) {
  if (input !== undefined && input !== null && typeof input !== 'object') {
    throw new ValidationError('calendarState must be an object keyed by resource name.');
  }
  const source = input ?? {};
  const calendar = createEmptyCalendar();
  for (const resource of RESOURCES) {
    const row = Array.isArray(source[resource]) ? source[resource] : [];
    for (let i = 0; i < TOTAL_SLOTS; i += 1) {
      calendar[resource][i] = row[i] ? 1 : 0;
    }
  }
  return calendar;
}

/**
 * Validate the pathway and pre-compute the slot count of every step.
 * Durations must be positive multiples of 15 minutes.
 */
export function normalizePathway(steps) {
  if (!Array.isArray(steps) || steps.length === 0) {
    throw new ValidationError('pathwaySteps must be a non-empty array.');
  }

  const normalized = steps.map((step, index) => {
    if (!step || typeof step !== 'object') {
      throw new ValidationError(`Step ${index + 1} is not a valid object.`);
    }
    const duration = Number(step.durationMinutes ?? step.duration);
    if (!Number.isFinite(duration) || duration <= 0) {
      throw new ValidationError(`Step ${index + 1} must have a positive duration.`);
    }
    if (duration % SLOT_MINUTES !== 0) {
      throw new ValidationError(
        `Step ${index + 1} duration (${duration}m) must be a multiple of ${SLOT_MINUTES} minutes.`,
      );
    }
    const resource = resolveResource(step.resourceType ?? step.resource);
    const slots = duration / SLOT_MINUTES;
    return {
      name: String(step.name || step.resourceType || 'GAP').trim() || 'GAP',
      resource, // null => pure waiting gap, consumes time but no calendar cell
      durationMinutes: duration,
      slots,
    };
  });

  const totalSlots = normalized.reduce((sum, step) => sum + step.slots, 0);
  if (totalSlots > TOTAL_SLOTS) {
    throw new ValidationError(
      `Pathway is ${totalSlots * SLOT_MINUTES} minutes long, which does not fit in the ` +
        `${TOTAL_SLOTS * SLOT_MINUTES} minute clinic day.`,
    );
  }

  return { steps: normalized, totalSlots };
}

/**
 * Linear sliding-window search across every legal start index.
 *
 * For each candidate start `i` we walk the pathway; the moment a required cell
 * is already 1 we short-circuit, shift `i` by +1 and retry. Returns null when
 * no start index fits the whole pathway.
 */
export function findAvailableWindow(calendar, pathway) {
  const { steps, totalSlots } = pathway;
  const lastStart = TOTAL_SLOTS - totalSlots;

  for (let start = 0; start <= lastStart; start += 1) {
    const allocatedSlots = [];
    let cursor = start;
    let fits = true;

    for (const step of steps) {
      if (step.resource) {
        for (let k = 0; k < step.slots; k += 1) {
          const slotIndex = cursor + k;
          if (calendar[step.resource][slotIndex] === 1) {
            fits = false; // short-circuit: this window is dead
            break;
          }
          allocatedSlots.push({
            slotIndex,
            time: slotToTime(slotIndex),
            resource: step.resource,
            step: step.name,
          });
        }
      }
      if (!fits) break;
      cursor += step.slots;
    }

    if (fits) {
      return { startSlot: start, endSlotExclusive: start + totalSlots, allocatedSlots };
    }
  }

  return null;
}

/** Mark every allocated cell as occupied on a copy of the calendar. */
export function applyAllocation(calendar, allocatedSlots) {
  const next = cloneCalendar(calendar);
  for (const { resource, slotIndex } of allocatedSlots) {
    next[resource][slotIndex] = 1;
  }
  return next;
}

/**
 * Full booking pass: normalize input, find a window, and produce the API payload.
 * Throws ValidationError for bad input; returns { success: false, message } when
 * the input was valid but the day is simply full.
 */
export function scheduleNextPatient({ calendarState, pathwaySteps, patientId }) {
  const calendar = normalizeCalendar(calendarState);
  const pathway = normalizePathway(pathwaySteps);

  const window = findAvailableWindow(calendar, pathway);
  if (!window) {
    return {
      success: false,
      message:
        `No continuous ${pathway.totalSlots * SLOT_MINUTES} minute window is available for the ` +
        'current pathway between 08:00 AM and 05:00 PM.',
      updatedCalendarState: calendar,
    };
  }

  const updatedCalendarState = applyAllocation(calendar, window.allocatedSlots);

  return {
    success: true,
    patientId,
    startSlot: window.startSlot,
    endSlot: window.endSlotExclusive - 1,
    startTime: slotToTime(window.startSlot),
    endTime: slotToTime(window.endSlotExclusive),
    totalDurationMinutes: pathway.totalSlots * SLOT_MINUTES,
    allocatedSlots: window.allocatedSlots,
    updatedCalendarState,
  };
}
