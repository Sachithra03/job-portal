import {
  createAsyncThunk,
  createSlice,
} from "@reduxjs/toolkit";
import axios from "axios";

import { getCompanyDashboardData } from "@/services/dashboard.service";
import type { CompanyDashboardData } from "@/types/dashboard";

type DashboardStatus =
  | "idle"
  | "loading"
  | "succeeded"
  | "failed";

interface DashboardState {
  data: CompanyDashboardData | null;
  status: DashboardStatus;
  error: string | null;
}

const initialState: DashboardState = {
  data: null,
  status: "idle",
  error: null,
};

export const fetchCompanyDashboard = createAsyncThunk<
  CompanyDashboardData,
  void,
  { rejectValue: string }
>(
  "dashboard/fetchCompanyDashboard",
  async (_, { rejectWithValue, signal }) => {
    try {
      return await getCompanyDashboardData(signal);
    } catch (error: unknown) {
      if (axios.isAxiosError<{ message?: string }>(error)) {
        return rejectWithValue(
          error.response?.data?.message ??
            "Unable to load dashboard data"
        );
      }

      return rejectWithValue("Something went wrong while loading the dashboard");
    }
  }
);

const dashboardSlice = createSlice({
  name: "dashboard",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(fetchCompanyDashboard.pending, (state) => {
      state.status = "loading";
      state.error = null;
    });

    builder.addCase(fetchCompanyDashboard.fulfilled, (state, action) => {
      state.status = "succeeded";
      state.data = action.payload;
      state.error = null;
    });

    builder.addCase(fetchCompanyDashboard.rejected, (state, action) => {
      if (action.meta.aborted) {
        state.status = "idle";
        return;
      }

      state.status = "failed";
      state.error =
        action.payload ??
        action.error.message ??
        "Unable to load dashboard data";
    });
  },
});

export default dashboardSlice.reducer;
