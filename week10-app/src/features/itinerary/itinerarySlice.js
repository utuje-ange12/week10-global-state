import { createSlice, createSelector, nanoid } from "@reduxjs/toolkit";
import { bookingSubmitted } from "../booking/bookingThunks";
import { sessionEnded } from "../session/sessionActions";

export const initialState = { days: ["day-1", "day-2", "day-3"], activities: [] };
const inDay = (state, dayId) =>
  state.activities.filter((a) => a.dayId === dayId).sort((a, b) => a.order - b.order);
const renumber = (list) => list.forEach((a, i) => (a.order = i));

const slice = createSlice({
  name: "itinerary",
  initialState,
  reducers: {
    activityAdded: {
      reducer(state, { payload }) {
        state.activities.push({ ...payload, order: inDay(state, payload.dayId).length });
      },
      prepare({ dayId, name, cost = 0 }) {
        return { payload: { id: nanoid(), dayId, name, cost, notes: "" } };
      },
    },
    activityMoved(state, { payload: { id, direction } }) { // -1 up, +1 down
      const a = state.activities.find((x) => x.id === id);
      if (!a) return;
      const list = inDay(state, a.dayId);
      const i = list.findIndex((x) => x.id === id);
      const j = i + direction;
      if (j < 0 || j >= list.length) return;
      [list[i], list[j]] = [list[j], list[i]];
      renumber(list);
    },
    activityMovedToDay(state, { payload: { id, dayId } }) {
      const a = state.activities.find((x) => x.id === id);
      if (!a || a.dayId === dayId) return;
      const old = a.dayId;
      a.dayId = dayId;
      a.order = inDay(state, dayId).length - 1; // list now includes a
      renumber(inDay(state, old));
    },
    activityRemoved(state, { payload: id }) {
      const a = state.activities.find((x) => x.id === id);
      if (!a) return;
      state.activities = state.activities.filter((x) => x.id !== id);
      renumber(inDay(state, a.dayId));
    },
    activityNoteChanged(state, { payload: { id, notes } }) {
      const a = state.activities.find((x) => x.id === id);
      if (a) a.notes = notes;
    },
  },
  extraReducers: (b) => {
    b.addCase(bookingSubmitted.fulfilled, () => initialState) // cross-slice reaction #1
      .addCase(sessionEnded, () => initialState);             // cross-slice reaction #2
  },
});
export const { activityAdded, activityMoved, activityMovedToDay, activityRemoved, activityNoteChanged } = slice.actions;
export default slice.reducer;

export const selectActivities = (s) => s.itinerary.activities;
export const selectDays = (s) => s.itinerary.days;
export const selectActivitiesForDay = createSelector(
  [selectActivities, (_s, dayId) => dayId],
  (acts, dayId) => acts.filter((a) => a.dayId === dayId).toSorted((a, b) => a.order - b.order)
);
export const selectTotalSpent = createSelector([selectActivities], (acts) =>
  acts.reduce((sum, a) => sum + a.cost, 0)
);
export const selectActivityCount = createSelector([selectActivities], (a) => a.length);
