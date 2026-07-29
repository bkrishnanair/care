import React from 'react';

import {
  RESOURCES,
  RESOURCE_COLORS,
  SLOT_TIMES,
  TOTAL_SLOTS,
  patientColor,
} from '../constants.js';

export const cellKey = (resource, slotIndex) => `${resource}:${slotIndex}`;

function cellAppearance(resource, slotIndex, manual, booking) {
  if (booking) {
    const palette = patientColor(booking.patientNumber);
    return {
      style: { backgroundColor: palette.fill, color: palette.text },
      label: booking.patientId,
      title: `${booking.patientId} — ${booking.step} @ ${booking.time}`,
    };
  }
  if (manual === 1) {
    const palette = RESOURCE_COLORS[resource];
    return {
      style: { backgroundColor: palette.block, color: palette.text },
      label: '',
      title: `${resource} manually blocked at ${SLOT_TIMES[slotIndex]}`,
    };
  }
  return {
    style: { backgroundColor: '#ffffff' },
    label: '',
    title: `${resource} free at ${SLOT_TIMES[slotIndex]} — click to block`,
  };
}

export default function CalendarGrid({ manual, bookings, onToggle }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <header className="border-b border-slate-200 px-5 py-4">
        <h2 className="text-lg font-semibold text-slate-900">Monday — 08:00 to 17:00</h2>
        <p className="text-sm text-slate-500">
          {TOTAL_SLOTS} slots of 15 minutes. Click any cell to toggle a manual block.
        </p>
      </header>

      <div className="overflow-x-auto px-5 py-4">
        <table className="w-full min-w-[440px] table-fixed border-collapse select-none">
          <thead>
            <tr>
              <th className="w-20 border border-slate-300 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-500">
                Time
              </th>
              {RESOURCES.map((resource) => (
                <th
                  key={resource}
                  className="border border-slate-300 px-2 py-1 text-xs font-semibold"
                  style={{
                    backgroundColor: RESOURCE_COLORS[resource].soft,
                    color: '#1f2937',
                  }}
                >
                  {resource}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SLOT_TIMES.map((time, slotIndex) => (
              <tr key={time}>
                <th
                  scope="row"
                  className="border border-slate-300 bg-emerald-50 px-2 py-0 text-right text-[11px] font-medium text-slate-600"
                  style={{ height: '22px' }}
                >
                  {time}
                </th>
                {RESOURCES.map((resource) => {
                  const booking = bookings.get(cellKey(resource, slotIndex));
                  const { style, label, title } = cellAppearance(
                    resource,
                    slotIndex,
                    manual[resource][slotIndex],
                    booking,
                  );
                  return (
                    <td key={resource} className="border border-slate-300 p-0">
                      <button
                        type="button"
                        onClick={() => onToggle(resource, slotIndex)}
                        title={title}
                        aria-label={title}
                        className="block h-[22px] w-full cursor-pointer px-1 text-left text-[10px] leading-none font-semibold transition-opacity hover:opacity-80"
                        style={style}
                      >
                        {label}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
