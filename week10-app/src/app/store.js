import { configureStore } from "@reduxjs/toolkit";
import itinerary from "../features/itinerary/itinerarySlice";
import budget from "../features/budget/budgetSlice";
import booking from "../features/booking/bookingSlice";
import ui from "../features/ui/uiSlice";

const KEY = "rwanda-explorer-v1";
const load = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) ?? undefined; } catch { return undefined; }
};
export const makeStore = (preloadedState) =>
  configureStore({ reducer: { itinerary, budget, booking, ui }, preloadedState });

export const store = makeStore(load()); // only itinerary, budget, ui are ever saved

let timer = null; // throttled save (max once per 500 ms)
store.subscribe(() => {
  if (timer) return;
  timer = setTimeout(() => {
    timer = null;
    const { itinerary, budget, ui } = store.getState();
    try { localStorage.setItem(KEY, JSON.stringify({ itinerary, budget, ui })); } catch {}
  }, 500);
});
