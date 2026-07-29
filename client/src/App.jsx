import React, { useMemo, useState } from 'react';

import BookingsPanel from './components/BookingsPanel.jsx';
import CalendarGrid, { cellKey } from './components/CalendarGrid.jsx';
import PathwayBuilder from './components/PathwayBuilder.jsx';
import { resetSchedule, scheduleNextPatient } from './api.js';
import { DEFAULT_PATHWAY, RESOURCES, createEmptyMatrix } from './constants.js';

/**
 * Occupancy is tracked in two layers so bookings stay attributable:
 *   `manual`   — 0/1 cells the user toggled by hand
 *   `patients` — one entry per scheduled patient, each owning its allocated cells
 * The union of the two is the 0/1 matrix the API sees.
 */
function mergeCalendarState(manual, patients) {
  const merged = Object.fromEntries(RESOURCES.map((r) => [r, [...manual[r]]]));
  for (const patient of patients) {
    for (const slot of patient.allocatedSlots) {
      merged[slot.resource][slot.slotIndex] = 1;
    }
  }
  return merged;
}

export default function App() {
  const [pathway, setPathway] = useState(DEFAULT_PATHWAY);
  const [manual, setManual] = useState(createEmptyMatrix);
  const [patients, setPatients] = useState([]);
  const [notice, setNotice] = useState(null); // { tone: 'success' | 'warning' | 'error', message }
  const [busy, setBusy] = useState(false);

  const calendarState = useMemo(() => mergeCalendarState(manual, patients), [manual, patients]);

  const bookings = useMemo(() => {
    const map = new Map();
    for (const patient of patients) {
      for (const slot of patient.allocatedSlots) {
        map.set(cellKey(slot.resource, slot.slotIndex), {
          patientId: patient.patientId,
          patientNumber: patient.patientNumber,
          step: slot.step,
          time: slot.time,
        });
      }
    }
    return map;
  }, [patients]);

  const toggleCell = (resource, slotIndex) => {
    const booking = bookings.get(cellKey(resource, slotIndex));
    if (booking) {
      setNotice({
        tone: 'warning',
        message: `That slot is booked for ${booking.patientId} (${booking.step}). Reset the day to clear patient bookings.`,
      });
      return;
    }
    setManual((prev) => {
      const next = Object.fromEntries(RESOURCES.map((r) => [r, [...prev[r]]]));
      next[resource][slotIndex] = next[resource][slotIndex] === 1 ? 0 : 1;
      return next;
    });
  };

  const handleSchedule = async () => {
    if (pathway.length === 0) {
      setNotice({ tone: 'warning', message: 'Add at least one step to the pathway first.' });
      return;
    }

    setBusy(true);
    setNotice(null);
    try {
      const pathwaySteps = pathway.map(({ name, resourceType, durationMinutes }) => ({
        name,
        resourceType,
        durationMinutes,
      }));
      const result = await scheduleNextPatient(calendarState, pathwaySteps);

      if (!result.success) {
        setNotice({ tone: 'warning', message: result.message });
        return;
      }

      setPatients((prev) => [
        ...prev,
        {
          patientId: result.patientId,
          patientNumber: prev.length + 1,
          startSlot: result.startSlot,
          startTime: result.startTime,
          endTime: result.endTime,
          totalDurationMinutes: result.totalDurationMinutes,
          allocatedSlots: result.allocatedSlots,
        },
      ]);
      setNotice({
        tone: 'success',
        message: `${result.patientId} scheduled ${result.startTime} → ${result.endTime} (starting at slot ${result.startSlot}).`,
      });
    } catch (error) {
      setNotice({ tone: 'error', message: error.message });
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    setBusy(true);
    try {
      await resetSchedule();
      setManual(createEmptyMatrix());
      setPatients([]);
      setNotice({ tone: 'success', message: 'Calendar cleared and patient numbering restarted.' });
    } catch (error) {
      setNotice({ tone: 'error', message: error.message });
    } finally {
      setBusy(false);
    }
  };

  const clearManualBlocks = () => {
    setManual(createEmptyMatrix());
    setNotice({ tone: 'success', message: 'Manual blocks cleared. Patient bookings kept.' });
  };

  const noticeStyles = {
    success: 'border-emerald-300 bg-emerald-50 text-emerald-800',
    warning: 'border-amber-300 bg-amber-50 text-amber-900',
    error: 'border-rose-300 bg-rose-50 text-rose-800',
  };

  return (
    <div className="min-h-full">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Care Pathway Scheduler</h1>
            <p className="text-sm text-slate-500">
              Sliding-window allocation across Doctor, NMT, Patient and Scan resources.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleSchedule}
              disabled={busy}
              className="rounded-md bg-violet-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-violet-700 disabled:opacity-50"
            >
              {busy ? 'Scheduling…' : 'Schedule Next Patient'}
            </button>
            <button
              type="button"
              onClick={clearManualBlocks}
              disabled={busy}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Clear manual blocks
            </button>
            <button
              type="button"
              onClick={handleReset}
              disabled={busy}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Reset day
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-6">
        {notice && (
          <div
            role="status"
            className={`mb-5 flex items-start justify-between gap-4 rounded-lg border px-4 py-3 text-sm ${noticeStyles[notice.tone]}`}
          >
            <span>{notice.message}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Dismiss message"
              className="shrink-0 font-semibold opacity-60 hover:opacity-100"
            >
              ✕
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_600px]">
          <div className="space-y-6">
            <PathwayBuilder steps={pathway} onChange={setPathway} disabled={busy} />
            <BookingsPanel patients={patients} />
          </div>
          <CalendarGrid manual={manual} bookings={bookings} onToggle={toggleCell} />
        </div>
      </main>
    </div>
  );
}
