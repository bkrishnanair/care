import test from 'node:test';
import assert from 'node:assert/strict';

import { DEFAULT_PATHWAY } from './constants.js';
import {
  ValidationError,
  createEmptyCalendar,
  normalizePathway,
  scheduleNextPatient,
} from './scheduler.js';

test('default pathway books the very first window on an empty day', () => {
  const result = scheduleNextPatient({
    calendarState: createEmptyCalendar(),
    pathwaySteps: DEFAULT_PATHWAY,
    patientId: 'Patient 1',
  });

  assert.equal(result.success, true);
  assert.equal(result.startSlot, 0);
  assert.equal(result.startTime, '08:00 AM');
  assert.equal(result.endTime, '11:45 AM'); // 45 + 30 + 60 + 60 + 30 = 225m
  assert.equal(result.allocatedSlots.length, 15);
  assert.deepEqual(result.allocatedSlots[0], {
    slotIndex: 0,
    time: '08:00 AM',
    resource: 'Doctor',
    step: 'Doctor 45m',
  });
  // Doctor busy 0..2 (first step) and 13..14 (final step), free in between.
  assert.deepEqual(result.updatedCalendarState.Doctor.slice(0, 4), [1, 1, 1, 0]);
  assert.deepEqual(result.updatedCalendarState.Doctor.slice(12, 16), [0, 1, 1, 0]);
  assert.deepEqual(result.updatedCalendarState.NMT.slice(2, 6), [0, 1, 1, 0]);
  assert.deepEqual(result.updatedCalendarState.Patient.slice(4, 10), [0, 1, 1, 1, 1, 0]);
  assert.deepEqual(result.updatedCalendarState.Scan.slice(8, 14), [0, 1, 1, 1, 1, 0]);
});

test('a blocked cell shifts the whole pathway forward', () => {
  const calendar = createEmptyCalendar();
  calendar.Doctor[0] = 1; // 08:00 doctor is taken

  const result = scheduleNextPatient({
    calendarState: calendar,
    pathwaySteps: DEFAULT_PATHWAY,
    patientId: 'Patient 1',
  });

  assert.equal(result.success, true);
  assert.equal(result.startSlot, 1);
  assert.equal(result.startTime, '08:15 AM');
});

test('back to back patients never overwrite each other', () => {
  const first = scheduleNextPatient({
    calendarState: createEmptyCalendar(),
    pathwaySteps: DEFAULT_PATHWAY,
    patientId: 'Patient 1',
  });
  const second = scheduleNextPatient({
    calendarState: first.updatedCalendarState,
    pathwaySteps: DEFAULT_PATHWAY,
    patientId: 'Patient 2',
  });

  assert.equal(second.success, true);
  assert.ok(second.startSlot > first.startSlot);

  const firstCells = new Set(first.allocatedSlots.map((s) => `${s.resource}:${s.slotIndex}`));
  for (const slot of second.allocatedSlots) {
    assert.equal(firstCells.has(`${slot.resource}:${slot.slotIndex}`), false);
  }
});

test('gap steps consume time without reserving a resource', () => {
  const pathway = [
    { name: 'Doctor 15m', resourceType: 'Doctor', durationMinutes: 15 },
    { name: 'GAP 30m', resourceType: 'None', durationMinutes: 30 },
    { name: 'Scan 15m', resourceType: 'Scan', durationMinutes: 15 },
  ];
  const result = scheduleNextPatient({
    calendarState: createEmptyCalendar(),
    pathwaySteps: pathway,
    patientId: 'Patient 1',
  });

  assert.equal(result.success, true);
  assert.equal(result.allocatedSlots.length, 2);
  assert.deepEqual(
    result.allocatedSlots.map((s) => [s.resource, s.slotIndex]),
    [
      ['Doctor', 0],
      ['Scan', 3],
    ],
  );
});

test('a full day reports failure instead of throwing', () => {
  const calendar = createEmptyCalendar();
  calendar.Doctor = calendar.Doctor.map(() => 1);

  const result = scheduleNextPatient({
    calendarState: calendar,
    pathwaySteps: DEFAULT_PATHWAY,
    patientId: 'Patient 1',
  });

  assert.equal(result.success, false);
  assert.match(result.message, /No continuous/);
});

test('durations must be positive multiples of 15 minutes', () => {
  assert.throws(
    () => normalizePathway([{ name: 'Doctor', resourceType: 'Doctor', durationMinutes: 20 }]),
    ValidationError,
  );
  assert.throws(
    () => normalizePathway([{ name: 'Doctor', resourceType: 'Doctor', durationMinutes: 0 }]),
    ValidationError,
  );
  assert.throws(() => normalizePathway([]), ValidationError);
});

test('a pathway longer than the clinic day is rejected', () => {
  assert.throws(
    () => normalizePathway([{ name: 'Marathon', resourceType: 'Doctor', durationMinutes: 600 }]),
    ValidationError,
  );
});

test('the last legal window ends exactly at 05:00 PM', () => {
  const calendar = createEmptyCalendar();
  for (let i = 0; i < 34; i += 1) calendar.Doctor[i] = 1;

  const result = scheduleNextPatient({
    calendarState: calendar,
    pathwaySteps: [{ name: 'Doctor 30m', resourceType: 'Doctor', durationMinutes: 30 }],
    patientId: 'Patient 1',
  });

  assert.equal(result.success, true);
  assert.equal(result.startSlot, 34);
  assert.equal(result.startTime, '04:30 PM');
  assert.equal(result.endTime, '05:00 PM');
});
