import express from 'express';
import cors from 'cors';

import {
  DEFAULT_PATHWAY,
  RESOURCES,
  SLOT_MINUTES,
  TOTAL_SLOTS,
  slotToTime,
} from './constants.js';
import {
  ValidationError,
  createEmptyCalendar,
  normalizeCalendar,
  scheduleNextPatient,
} from './scheduler.js';

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

// ---------------------------------------------------------------------------
// In-memory state. The client is the source of truth for cell occupancy (it
// sends the full matrix on every request), but the server keeps the last known
// matrix and the patient counter so bookings stay sequential across clients.
// ---------------------------------------------------------------------------
const state = {
  calendar: createEmptyCalendar(),
  patientCount: 0,
};

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, uptimeSeconds: Math.round(process.uptime()) });
});

/** Grid metadata + the default pathway preset the UI loads on first paint. */
app.get('/api/config', (_req, res) => {
  res.json({
    resources: RESOURCES,
    slotMinutes: SLOT_MINUTES,
    totalSlots: TOTAL_SLOTS,
    slotTimes: Array.from({ length: TOTAL_SLOTS }, (_, i) => slotToTime(i)),
    defaultPathway: DEFAULT_PATHWAY,
  });
});

app.get('/api/state', (_req, res) => {
  res.json({ calendarState: state.calendar, patientCount: state.patientCount });
});

app.post('/api/reset', (_req, res) => {
  state.calendar = createEmptyCalendar();
  state.patientCount = 0;
  res.json({ success: true, calendarState: state.calendar, patientCount: 0 });
});

/**
 * POST /api/schedule
 * Body: { calendarState, pathwaySteps }
 * Finds the earliest continuous window that satisfies the whole pathway,
 * marks it occupied, and returns the booking payload.
 */
app.post('/api/schedule', (req, res) => {
  const { calendarState, pathwaySteps } = req.body ?? {};

  try {
    const patientId = `Patient ${state.patientCount + 1}`;
    const result = scheduleNextPatient({ calendarState, pathwaySteps, patientId });

    if (!result.success) {
      // Valid request, but the day is full — keep the counter untouched.
      state.calendar = normalizeCalendar(calendarState);
      return res.status(200).json(result);
    }

    state.calendar = result.updatedCalendarState;
    state.patientCount += 1;
    return res.json(result);
  } catch (error) {
    if (error instanceof ValidationError) {
      return res.status(400).json({ success: false, message: error.message });
    }
    console.error('[schedule] unexpected error', error);
    return res.status(500).json({ success: false, message: 'Internal scheduling error.' });
  }
});

app.use('/api', (_req, res) => {
  res.status(404).json({ success: false, message: 'Unknown API route.' });
});

app.listen(PORT, () => {
  console.log(`Care pathway scheduling API listening on http://localhost:${PORT}`);
});
