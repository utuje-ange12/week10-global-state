import { createAsyncThunk } from "@reduxjs/toolkit";
import { submitBooking } from "../../api/bookingApi";
export const bookingSubmitted = createAsyncThunk(
  "booking/submitted",
  async (_, { getState, rejectWithValue }) => {
    try {
      const { itinerary, booking } = getState();
      if (!itinerary.activities.length) return rejectWithValue("Cannot submit an empty itinerary.");
      if (!booking.traveller?.email) return rejectWithValue("Traveller details are incomplete.");
      return await submitBooking({ traveller: booking.traveller, activities: itinerary.activities });
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : "Unexpected error.");
    }
  }
);
