import { createSlice } from "@reduxjs/toolkit";
import { bookingSubmitted } from "./bookingThunks";
import { sessionEnded } from "../session/sessionActions";

// status machine: idle -> submitting -> succeeded | failed (retry -> submitting)
export const initialState = { step: "details", status: "idle", traveller: {}, reference: null, error: null };
const slice = createSlice({
  name: "booking",
  initialState,
  reducers: {
    travellerDetailsSaved(state, { payload }) { state.traveller = payload; state.step = "review"; },
    checkoutStepChanged(state, { payload }) { state.step = payload; },
    bookingReset: () => initialState,
  },
  extraReducers: (b) => {
    b.addCase(bookingSubmitted.pending, (s) => { s.status = "submitting"; s.error = null; })
      .addCase(bookingSubmitted.fulfilled, (s, { payload }) => { s.status = "succeeded"; s.reference = payload.reference; s.step = "confirm"; })
      .addCase(bookingSubmitted.rejected, (s, { payload, error }) => { s.status = "failed"; s.error = payload ?? error.message; })
      .addCase(sessionEnded, () => initialState);
  },
});
export const { travellerDetailsSaved, checkoutStepChanged, bookingReset } = slice.actions;
export default slice.reducer;
export const selectBooking = (s) => s.booking;
export const selectBookingStatus = (s) => s.booking.status;
