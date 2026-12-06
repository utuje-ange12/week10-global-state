import { createSlice } from "@reduxjs/toolkit";
// Preferences in Redux (not Context): they must persist, show in DevTools, and the
// currency is read by the budget UI, so one store keeps persistence in one place.
const slice = createSlice({
  name: "ui",
  initialState: { theme: "light", currency: "RWF" },
  reducers: {
    themeToggled(s) { s.theme = s.theme === "light" ? "dark" : "light"; },
    currencyChanged(s, { payload }) { s.currency = payload; },
  },
});
export const { themeToggled, currencyChanged } = slice.actions;
export default slice.reducer;
export const selectTheme = (s) => s.ui.theme;
export const selectCurrency = (s) => s.ui.currency;
export const USD_RATE = 1 / 1400; // fixed demo rate
export const formatMoney = (rwf, cur) =>
  cur === "USD" ? `$${(rwf * USD_RATE).toFixed(2)}` : `${rwf.toLocaleString()} RWF`;
