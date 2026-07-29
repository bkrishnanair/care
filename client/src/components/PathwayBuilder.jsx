import React, { useState } from 'react';

import {
  CUSTOM_PATHWAY_EXAMPLE,
  DEFAULT_PATHWAY,
  NO_RESOURCE,
  RESOURCE_COLORS,
  RESOURCE_OPTIONS,
  SLOT_MINUTES,
  TOTAL_SLOTS,
} from '../constants.js';

const DURATION_OPTIONS = Array.from({ length: TOTAL_SLOTS }, (_, i) => (i + 1) * SLOT_MINUTES);

let stepSequence = 0;
const nextStepId = () => `step-${Date.now()}-${(stepSequence += 1)}`;

function swatchStyle(resourceType) {
  const palette = RESOURCE_COLORS[resourceType];
  return palette
    ? { backgroundColor: palette.block }
    : { backgroundColor: '#ffffff', border: '1px dashed #94a3b8' };
}

export default function PathwayBuilder({ steps, onChange, disabled }) {
  const [draftName, setDraftName] = useState('');
  const [draftResource, setDraftResource] = useState('Doctor');
  const [draftDuration, setDraftDuration] = useState(30);

  const totalMinutes = steps.reduce((sum, step) => sum + step.durationMinutes, 0);
  const totalSlots = totalMinutes / SLOT_MINUTES;
  const overflows = totalSlots > TOTAL_SLOTS;

  const updateStep = (id, patch) =>
    onChange(steps.map((step) => (step.id === id ? { ...step, ...patch } : step)));

  const removeStep = (id) => onChange(steps.filter((step) => step.id !== id));

  const moveStep = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= steps.length) return;
    const next = [...steps];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const addStep = (event) => {
    event.preventDefault();
    onChange([
      ...steps,
      {
        id: nextStepId(),
        name: draftName.trim() || (draftResource === NO_RESOURCE ? 'GAP' : draftResource),
        resourceType: draftResource,
        durationMinutes: Number(draftDuration),
      },
    ]);
    setDraftName('');
  };

  const loadPreset = (preset) =>
    onChange(preset.map((step) => ({ ...step, id: nextStepId() })));

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Care Pathway Builder</h2>
          <p className="text-sm text-slate-500">
            Ordered appointment steps. Durations are multiples of {SLOT_MINUTES} minutes.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => loadPreset(DEFAULT_PATHWAY)}
            disabled={disabled}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Default preset
          </button>
          <button
            type="button"
            onClick={() => loadPreset(CUSTOM_PATHWAY_EXAMPLE)}
            disabled={disabled}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Custom example
          </button>
          <button
            type="button"
            onClick={() => onChange([])}
            disabled={disabled || steps.length === 0}
            className="rounded-md border border-rose-300 px-3 py-1.5 text-sm font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
          >
            Clear
          </button>
        </div>
      </header>

      <div className="px-5 py-4">
        {steps.length === 0 ? (
          <p className="rounded-md border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">
            The pathway is empty. Add a step below or load a preset.
          </p>
        ) : (
          <ol className="space-y-2">
            {steps.map((step, index) => (
              <li
                key={step.id}
                className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
              >
                <span className="w-6 text-sm font-semibold text-slate-400">{index + 1}</span>
                <span
                  className="h-5 w-5 shrink-0 rounded"
                  style={swatchStyle(step.resourceType)}
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={step.name}
                  onChange={(e) => updateStep(step.id, { name: e.target.value })}
                  disabled={disabled}
                  aria-label={`Step ${index + 1} name`}
                  className="min-w-0 flex-1 rounded-md border border-slate-300 px-2 py-1 text-sm focus:border-slate-500 focus:outline-none disabled:opacity-50"
                />
                <select
                  value={step.resourceType}
                  onChange={(e) => updateStep(step.id, { resourceType: e.target.value })}
                  disabled={disabled}
                  aria-label={`Step ${index + 1} resource`}
                  className="rounded-md border border-slate-300 bg-white px-2 py-1 text-sm focus:border-slate-500 focus:outline-none disabled:opacity-50"
                >
                  {RESOURCE_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option === NO_RESOURCE ? 'GAP (no resource)' : option}
                    </option>
                  ))}
                </select>
                <select
                  value={step.durationMinutes}
                  onChange={(e) =>
                    updateStep(step.id, { durationMinutes: Number(e.target.value) })
                  }
                  disabled={disabled}
                  aria-label={`Step ${index + 1} duration`}
                  className="rounded-md border border-slate-300 bg-white px-2 py-1 text-sm focus:border-slate-500 focus:outline-none disabled:opacity-50"
                >
                  {DURATION_OPTIONS.map((minutes) => (
                    <option key={minutes} value={minutes}>
                      {minutes} min
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveStep(index, -1)}
                    disabled={disabled || index === 0}
                    aria-label={`Move step ${index + 1} up`}
                    className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => moveStep(index, 1)}
                    disabled={disabled || index === steps.length - 1}
                    aria-label={`Move step ${index + 1} down`}
                    className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => removeStep(step.id)}
                    disabled={disabled}
                    aria-label={`Remove step ${index + 1}`}
                    className="rounded border border-rose-300 bg-white px-2 py-1 text-xs text-rose-600 hover:bg-rose-50 disabled:opacity-30"
                  >
                    ✕
                  </button>
                </div>
              </li>
            ))}
          </ol>
        )}

        <form onSubmit={addStep} className="mt-4 flex flex-wrap items-end gap-2 border-t border-slate-200 pt-4">
          <label className="flex flex-col text-xs font-medium text-slate-500">
            Step name
            <input
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              placeholder="optional"
              disabled={disabled}
              className="mt-1 w-40 rounded-md border border-slate-300 px-2 py-1 text-sm text-slate-800 focus:border-slate-500 focus:outline-none disabled:opacity-50"
            />
          </label>
          <label className="flex flex-col text-xs font-medium text-slate-500">
            Resource
            <select
              value={draftResource}
              onChange={(e) => setDraftResource(e.target.value)}
              disabled={disabled}
              className="mt-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-sm text-slate-800 focus:border-slate-500 focus:outline-none disabled:opacity-50"
            >
              {RESOURCE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option === NO_RESOURCE ? 'GAP (no resource)' : option}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col text-xs font-medium text-slate-500">
            Duration
            <select
              value={draftDuration}
              onChange={(e) => setDraftDuration(Number(e.target.value))}
              disabled={disabled}
              className="mt-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-sm text-slate-800 focus:border-slate-500 focus:outline-none disabled:opacity-50"
            >
              {DURATION_OPTIONS.map((minutes) => (
                <option key={minutes} value={minutes}>
                  {minutes} min
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            disabled={disabled}
            className="rounded-md bg-slate-900 px-4 py-1.5 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
          >
            Add step
          </button>

          <p className="ml-auto text-sm text-slate-600">
            Total:{' '}
            <span className={overflows ? 'font-semibold text-rose-600' : 'font-semibold text-slate-900'}>
              {totalMinutes} min ({totalSlots} slots)
            </span>
          </p>
        </form>

        {overflows && (
          <p className="mt-2 text-sm font-medium text-rose-600">
            This pathway is longer than the {TOTAL_SLOTS * SLOT_MINUTES} minute clinic day and can
            never be scheduled.
          </p>
        )}
      </div>
    </section>
  );
}
