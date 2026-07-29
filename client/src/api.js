async function request(path, options = {}) {
  const response = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`The scheduling API returned a non-JSON response (${response.status}).`);
  }

  if (!response.ok) {
    throw new Error(payload?.message || `Request failed with status ${response.status}.`);
  }
  return payload;
}

export function scheduleNextPatient(calendarState, pathwaySteps) {
  return request('/api/schedule', {
    method: 'POST',
    body: JSON.stringify({ calendarState, pathwaySteps }),
  });
}

export function resetSchedule() {
  return request('/api/reset', { method: 'POST' });
}
