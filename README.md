# Care Pathway Scheduler

A full-stack care pathway scheduling engine. Define an ordered sequence of appointment
steps, block resources by hand on a Monday calendar, then let the backend place each new
patient into the earliest continuous window that satisfies the whole pathway.

- **Backend** — Node.js + Express (port `5000`)
- **Frontend** — React + Tailwind CSS via Vite (port `3000`)

## Quick start

```bash
npm install   # installs the server deps and the client workspace
npm run dev   # boots the API and the Vite dev server together
```

Then open <http://localhost:3000>. Vite proxies `/api/*` to the API on port 5000, so the
frontend needs no base-URL configuration.

```bash
npm test      # scheduler unit tests (node:test)
npm run build # production build of the client
```

## The domain model

The clinic day is **Monday 08:00 → 17:00 in 15 minute slots**, which is exactly 36 slots
(indices `0`–`35`). Four resources are tracked, each with its own row of 36 cells:

| Resource | Colour when manually blocked |
| --- | --- |
| Doctor | Orange |
| NMT | Blue |
| Patient | Gray |
| Scan | Green |

The calendar is a 2D matrix keyed by resource, where `0` = free and `1` = occupied:

```js
{ Doctor: [0, 0, 1, ...], NMT: [...], Patient: [...], Scan: [...] }
```

## UI

**Care Pathway Builder** — add, rename, reorder, retime and delete steps. Each step has a
name, a resource type (`Doctor`, `NMT`, `Patient`, `Scan`, or `GAP (no resource)`) and a
duration in multiples of 15 minutes. Two presets ship with the app:

- *Default preset* — Doctor 45m → NMT 30m → GAP/Patient 60m → Scan 60m → Doctor 30m (225 min)
- *Custom example* — Doctor 15m → Scan 30m → NMT 15m → GAP 15m (75 min)

"Clear" empties the pathway so you can build one from scratch.

**Monday calendar grid** — 36 rows × 4 resource columns. Clicking any free cell toggles a
manual block on and off; the cell takes its resource colour.

**Schedule Next Patient** — POSTs the current matrix and pathway to `/api/schedule` and
renders the returned allocation. Each patient gets its own colour from a rotating palette
(purple, teal, pink, amber, indigo, lime) so cohorts stay visually distinct from manual
blocks and from each other. Repeated clicks place Patient 2, Patient 3, … into the next
free window without disturbing existing bookings. When no window fits, a warning banner
explains why. Cells owned by a patient are protected from manual toggling — use "Reset day"
to clear them, or "Clear manual blocks" to drop only the hand-drawn blocks.

## Algorithm

`server/scheduler.js` runs a linear sliding-window search over every legal start index
(`0` to `36 - totalPathwaySlots`):

1. For candidate start `i`, walk the pathway steps in order.
2. Convert each duration into a slot count (45 min → 3 slots).
3. Check that every required cell for that step's resource is `0`.
4. If any cell is already `1`, short-circuit immediately, shift `i` by +1 and retry.
5. If all steps pass, mark the cells as occupied and return the booking payload.

A step with resource `GAP`/`None` advances the time cursor without reserving any cell, so
patients can overlap during pure waiting periods.

## API

### `POST /api/schedule`

Request:

```json
{ "calendarState": { "Doctor": [0, 0, ...] }, "pathwaySteps": [ { "name": "Doctor 45m", "resourceType": "Doctor", "durationMinutes": 45 } ] }
```

Response:

```json
{
  "success": true,
  "patientId": "Patient 1",
  "startSlot": 0,
  "endSlot": 14,
  "startTime": "08:00 AM",
  "endTime": "11:45 AM",
  "totalDurationMinutes": 225,
  "allocatedSlots": [
    { "slotIndex": 0, "time": "08:00 AM", "resource": "Doctor", "step": "Doctor 45m" }
  ],
  "updatedCalendarState": { "Doctor": [1, 1, 1, 0, ...] }
}
```

When the day is full the endpoint still returns `200` with `success: false` and a `message`
the UI surfaces as a banner. Malformed pathways (a duration that is not a positive multiple
of 15, an empty step list, or a pathway longer than the clinic day) return `400`.

### Other routes

| Route | Purpose |
| --- | --- |
| `GET /api/config` | Grid metadata, slot times, and the default pathway preset |
| `GET /api/state` | Last known matrix and the patient counter |
| `POST /api/reset` | Clear the matrix and restart patient numbering |
| `GET /api/health` | Liveness probe |

## Layout

```
server/
  constants.js      slot/time helpers, resource list, default pathway
  scheduler.js      validation, sliding-window search, allocation
  scheduler.test.js unit tests
  index.js          Express app and routes
client/
  src/App.jsx                    state orchestration
  src/constants.js               grid + colour definitions
  src/api.js                     fetch wrappers
  src/components/PathwayBuilder.jsx
  src/components/CalendarGrid.jsx
  src/components/BookingsPanel.jsx
```
