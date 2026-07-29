export const RESOURCES = ['Doctor', 'NMT', 'Patient', 'Scan'];

export const SLOT_MINUTES = 15;
export const TOTAL_SLOTS = 36; // Monday 08:00 -> 17:00
export const DAY_START_MINUTES = 8 * 60;

/** Sentinel used by the builder for a pure waiting GAP (no resource reserved). */
export const NO_RESOURCE = 'None';

export const RESOURCE_OPTIONS = [...RESOURCES, NO_RESOURCE];

/** Manual-block colours, matching the source scheduling sheet. */
export const RESOURCE_COLORS = {
  Doctor: { block: '#e8622a', soft: '#fbdcd0', text: '#ffffff' },
  NMT: { block: '#9dc3e6', soft: '#dce9f7', text: '#1e3a5f' },
  Patient: { block: '#8f8f8f', soft: '#d9d9d9', text: '#ffffff' },
  Scan: { block: '#1f6b33', soft: '#d7ead9', text: '#ffffff' },
};

/** Scheduled patients cycle through this palette so each cohort is distinct. */
export const PATIENT_COLORS = [
  { fill: '#7c3aed', text: '#ffffff', name: 'Purple' },
  { fill: '#0d9488', text: '#ffffff', name: 'Teal' },
  { fill: '#db2777', text: '#ffffff', name: 'Pink' },
  { fill: '#b45309', text: '#ffffff', name: 'Amber' },
  { fill: '#1d4ed8', text: '#ffffff', name: 'Indigo' },
  { fill: '#4d7c0f', text: '#ffffff', name: 'Lime' },
];

export function patientColor(patientNumber) {
  return PATIENT_COLORS[(patientNumber - 1) % PATIENT_COLORS.length];
}

export function slotToTime(slotIndex) {
  const totalMinutes = DAY_START_MINUTES + slotIndex * SLOT_MINUTES;
  const hours24 = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const suffix = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${String(hours12).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${suffix}`;
}

/** 24h label used down the left rail of the grid, e.g. "13:15". */
export function slotToLabel(slotIndex) {
  const totalMinutes = DAY_START_MINUTES + slotIndex * SLOT_MINUTES;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export const SLOT_TIMES = Array.from({ length: TOTAL_SLOTS }, (_, i) => slotToLabel(i));

export const DEFAULT_PATHWAY = [
  { id: 'step-1', name: 'Doctor', resourceType: 'Doctor', durationMinutes: 45 },
  { id: 'step-2', name: 'NMT', resourceType: 'NMT', durationMinutes: 30 },
  { id: 'step-3', name: 'GAP', resourceType: 'Patient', durationMinutes: 60 },
  { id: 'step-4', name: 'Scan', resourceType: 'Scan', durationMinutes: 60 },
  { id: 'step-5', name: 'Doctor', resourceType: 'Doctor', durationMinutes: 30 },
];

export const CUSTOM_PATHWAY_EXAMPLE = [
  { id: 'custom-1', name: 'Doctor', resourceType: 'Doctor', durationMinutes: 15 },
  { id: 'custom-2', name: 'Scan', resourceType: 'Scan', durationMinutes: 30 },
  { id: 'custom-3', name: 'NMT', resourceType: 'NMT', durationMinutes: 15 },
  { id: 'custom-4', name: 'GAP', resourceType: NO_RESOURCE, durationMinutes: 15 },
];

export function createEmptyMatrix() {
  return Object.fromEntries(RESOURCES.map((r) => [r, new Array(TOTAL_SLOTS).fill(0)]));
}
