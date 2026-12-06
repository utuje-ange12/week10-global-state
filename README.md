# Rwanda Explorer Trips

A trip planner built for Week 10 (Global State Management). Users browse Rwandan destinations, build a day-by-day itinerary, manage a budget in RWF and complete a simulated booking.

**Author:** UTUJE Ange Fidele
**Live app:** <PASTE LIVE URL>
**Video walkthrough:** <PASTE VIDEO URL>

## State plan

| State | Kind | Tool | Why |
|---|---|---|---|
| Destinations list | Server | React Query / RTK Query | Cached, with loading/error states. Never copied into a slice. |
| Search text | Local | `useState` | Only one component needs it, so typing doesn't re-render the app. |
| Region/type filter | URL | `useSearchParams` | Shareable and survives refresh and back/forward. |
| Itinerary (days, activities, notes) | Global client | Redux `itinerary` slice | Shared by the builder, budget and checkout. Needs predictable, debuggable updates. |
| Budget total + derived totals | Global client | Redux `budget` slice + `createSelector` | Spent and remaining are derived, not stored. |
| Checkout step + traveller details | Global client | Redux `booking` slice | Multi-step flow that checkout and review share. |
| Booking status (idle/submitting/succeeded/failed) | Global client | `createAsyncThunk` + `extraReducers` | Async lifecycle maps onto the thunk's pending/fulfilled/rejected. |
| Auth user | Shared | Context (`AuthProvider` + `useAuth`) | Rarely changes and is read in a few places. Not persisted. |
| Theme + currency | Shared | Redux `ui` slice | Persisted with the itinerary and budget, and visible in DevTools. |
| Form field drafts | Local | `useState` | Short-lived, owned by one form. |

## Data flow: add activity to day

```mermaid
flowchart LR
  A[Click Add] --> B["dispatch(activityAdded({dayId,name,cost}))"]
  B --> C["prepare(): generates id"]
  C --> D[itinerary reducer: pushes activity with Immer]
  D --> E[Store updates]
  E --> F["selectActivitiesForDay (createSelector)"]
  E --> G["selectSpent / selectRemaining / selectIsOverBudget"]
  F --> H[Day list re-renders]
  G --> I[Budget bar + warning update]
  E --> J[Store subscription: throttled save to localStorage]
```

## Slices

- **itinerary:** `activityAdded`, `activityMoved`, `activityMovedToDay`, `activityRemoved`, `activityNoteChanged`. Selectors: `selectActivitiesForDay`, `selectAllActivities`.
- **budget:** `budgetSet`. Selectors: `selectSpent`, `selectRemaining`, `selectIsOverBudget`, `selectPercentUsed`.
- **booking:** `travellerDetailsSaved`, `checkoutStepChanged`, `bookingReset`, `bookingSubmitted` (thunk). Selectors: `selectBookingStatus`, `selectTraveller`.
- **ui:** `themeToggled`, `currencyChanged`.
- **Cross-slice reactions (`extraReducers`):** `bookingSubmitted.fulfilled` clears the itinerary, and the logout/session-ended action resets itinerary and booking.

## Checkout state machine

`idle → submitting → succeeded | failed`, and `failed → submitting` on retry.

The thunk calls a fake API with a 500–1500 ms delay and a 20% random failure rate. On `pending`, status becomes `submitting`. On `fulfilled`, status becomes `succeeded`, the reference is stored, and the itinerary slice clears itself through `extraReducers`. On `rejected`, status becomes `failed`, the error message is shown and the user can retry. Status changes are announced through an `aria-live` region.

## Screenshots

| | |
|---|---|
| Desktop | ![desktop](docs/desktop.png) |
| Mobile (360px) | ![mobile](docs/mobile.png) |
| Over budget | ![over budget](docs/over-budget.png) |
| Booking success | ![success](docs/success.png) |
| Booking failure | ![failure](docs/failure.png) |
| Redux DevTools | ![devtools](docs/devtools.png) |

## Context vs Redux: what I learned

Context works well for values that rarely change and are read in a few places, like the logged-in user, because the provider and custom hook are simple. It re-renders every consumer on each change, so it is a poor fit for frequently updated data. Redux Toolkit suits the itinerary, budget and booking because many components share that state and it changes often. Event-named actions and the DevTools make every change traceable, and I could time-travel and skip actions while debugging. Memoised selectors with `createSelector` kept derived data like totals cheap and stopped needless re-renders. Keeping server data in React Query instead of a slice avoided hand-written caching and stale copies. The biggest lesson was to classify each piece of state first and only then choose the tool.

## Run locally

```bash
cd week10-app
npm install
npm run dev
```

## Run tests

```bash
cd week10-app
npm test
```