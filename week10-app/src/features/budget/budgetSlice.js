import { createSlice, createSelector } from "@reduxjs/toolkit";
import { selectTotalSpent } from "../itinerary/itinerarySlice";

const slice = createSlice({
  name: "budget",
  initialState: { total: 0 },
  reducers: { budgetSet(state, { payload }) { state.total = Math.max(0, Number(payload) || 0); } },
});
export const { budgetSet } = slice.actions;
export default slice.reducer;

export const selectBudgetTotal = (s) => s.budget.total;
export const selectRemaining = createSelector([selectBudgetTotal, selectTotalSpent], (t, s) => t - s);
export const selectIsOverBudget = createSelector([selectBudgetTotal, selectTotalSpent], (t, s) => t > 0 && s > t);
export const selectPercentUsed = createSelector([selectBudgetTotal, selectTotalSpent], (t, s) =>
  t > 0 ? Math.min(100, Math.round((s / t) * 100)) : 0
);
