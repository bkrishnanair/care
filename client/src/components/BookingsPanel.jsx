import React from 'react';

import { RESOURCES, RESOURCE_COLORS, patientColor } from '../constants.js';

export default function BookingsPanel({ patients }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <header className="border-b border-slate-200 px-5 py-4">
        <h2 className="text-lg font-semibold text-slate-900">Legend &amp; Bookings</h2>
      </header>

      <div className="space-y-4 px-5 py-4">
        <div>
          <h3 className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Manual blocks
          </h3>
          <ul className="flex flex-wrap gap-3">
            {RESOURCES.map((resource) => (
              <li key={resource} className="flex items-center gap-2 text-sm text-slate-700">
                <span
                  className="h-4 w-4 rounded border border-slate-300"
                  style={{ backgroundColor: RESOURCE_COLORS[resource].block }}
                />
                {resource}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Scheduled patients ({patients.length})
          </h3>
          {patients.length === 0 ? (
            <p className="text-sm text-slate-500">
              No patients scheduled yet. Use “Schedule Next Patient”.
            </p>
          ) : (
            <ul className="space-y-2">
              {patients.map((patient) => {
                const palette = patientColor(patient.patientNumber);
                return (
                  <li
                    key={patient.patientId}
                    className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-slate-200 px-3 py-2 text-sm"
                  >
                    <span
                      className="h-4 w-4 rounded border border-slate-300"
                      style={{ backgroundColor: palette.fill }}
                    />
                    <span className="font-semibold text-slate-900">{patient.patientId}</span>
                    <span className="text-slate-600">
                      {patient.startTime} → {patient.endTime}
                    </span>
                    <span className="text-slate-400">
                      slot {patient.startSlot} · {patient.totalDurationMinutes} min
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
