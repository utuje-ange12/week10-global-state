import { describe, it, expect } from "vitest";
import reducer, { activityAdded, activityMoved, activityMovedToDay, activityRemoved, selectActivitiesForDay, selectTotalSpent, initialState } from "../features/itinerary/itinerarySlice";
import budget, { budgetSet, selectIsOverBudget, selectRemaining, selectPercentUsed } from "../features/budget/budgetSlice";
import booking, { initialState as bookingInit } from "../features/booking/bookingSlice";
import { bookingSubmitted } from "../features/booking/bookingThunks";
import { sessionEnded } from "../features/session/sessionActions";

const add = (s, name, cost, dayId = "day-1") => reducer(s, activityAdded({ dayId, name, cost }));
const root = (acts, total) => ({ itinerary: { ...initialState, activities: acts }, budget: { total } });

describe("itinerary reducer", () => {
  it("adds an activity with a generated id (prepare)", () => {
    const s = add(initialState, "Gorillas", 500);
    expect(s.activities[0].id).toBeTruthy();
    expect(s.activities[0].order).toBe(0);
  });
  it("does not mutate previous state", () => {
    const before = add(initialState, "A", 1);
    const snapshot = JSON.parse(JSON.stringify(before));
    const after = add(before, "B", 2);
    expect(before).toEqual(snapshot);
    expect(after).not.toBe(before);
  });
  it("reorders within a day", () => {
    let s = add(add(initialState, "A", 1), "B", 2);
    s = reducer(s, activityMoved({ id: s.activities[1].id, direction: -1 }));
    expect(selectActivitiesForDay({ itinerary: s }, "day-1").map((a) => a.name)).toEqual(["B", "A"]);
  });
  it("moves to another day", () => {
    let s = add(initialState, "A", 1);
    s = reducer(s, activityMovedToDay({ id: s.activities[0].id, dayId: "day-2" }));
    expect(s.activities[0].dayId).toBe("day-2");
    expect(s.activities[0].order).toBe(0);
  });
  it("removes an activity", () => {
    const s = add(initialState, "A", 1);
    expect(reducer(s, activityRemoved(s.activities[0].id)).activities).toHaveLength(0);
  });
  it("clears on booking success and on session end", () => {
    const s = add(initialState, "A", 1);
    expect(reducer(s, bookingSubmitted.fulfilled({ reference: "X" }, "id")).activities).toHaveLength(0);
    expect(reducer(s, sessionEnded()).activities).toHaveLength(0);
  });
});

describe("budget selectors", () => {
  const acts = [{ cost: 300 }, { cost: 400 }];
  it("totals spent", () => expect(selectTotalSpent(root(acts, 1000))).toBe(700));
  it("over-budget only when spent exceeds total", () => {
    expect(selectIsOverBudget(root(acts, 600))).toBe(true);
    expect(selectIsOverBudget(root(acts, 700))).toBe(false);
    expect(selectIsOverBudget(root(acts, 0))).toBe(false);
  });
  it("remaining and percent", () => {
    expect(selectRemaining(root(acts, 1000))).toBe(300);
    expect(selectPercentUsed(root(acts, 1400))).toBe(50);
  });
  it("memoises: same input returns same reference", () => {
    const st = root([{ dayId: "d", order: 0, cost: 1 }], 5);
    expect(selectActivitiesForDay(st, "d")).toBe(selectActivitiesForDay(st, "d"));
  });
  it("budgetSet clamps negatives", () => expect(budget({ total: 0 }, budgetSet(-5)).total).toBe(0));
});

describe("booking reducer", () => {
  it("follows idle -> submitting -> failed -> succeeded", () => {
    let s = booking(bookingInit, bookingSubmitted.pending("id"));
    expect(s.status).toBe("submitting");
    s = booking(s, bookingSubmitted.rejected(null, "id", undefined, "Busy"));
    expect(s.status).toBe("failed");
    s = booking(s, bookingSubmitted.fulfilled({ reference: "RWX-1" }, "id"));
    expect(s.status).toBe("succeeded");
    expect(s.reference).toBe("RWX-1");
  });
});
