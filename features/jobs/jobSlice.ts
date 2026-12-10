import {
  createSlice,
  createAsyncThunk,
} from "@reduxjs/toolkit";

import axios from "axios";

import type {
  Job,
  CreateJobInput,
} from "@/types/job";

import { createJob as createJobRequest } from "@/services/jobs.service";

// Jobs State Structure
interface JobsState {
  jobs: Job[];
  createStatus: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
}

// Initial State
const initialState: JobsState = {
  jobs: [],
  createStatus: "idle",
  error: null,
};

// Create Job Async Thunk
export const createJob = createAsyncThunk<
  Job,
  CreateJobInput,
  { rejectValue: string }
>(
  "jobs/createJob",

  async (jobData, { rejectWithValue, signal }) => {
    try {
      const response = await createJobRequest(
        jobData,
        signal
      );

      return response.job;

    } catch (error: unknown) {

      if (axios.isAxiosError<{ message?: string }>(error)) {
        return rejectWithValue(
          error.response?.data?.message ??
          "Unable to create job"
        );
      }

      return rejectWithValue(
        "Something went wrong while creating the job"
      );
    }
  }
);

// Create Jobs Slice
const jobsSlice = createSlice({
  name: "jobs",
  initialState,

  reducers: {
    resetCreateJobStatus: (state) => {
      state.createStatus = "idle";
      state.error = null;
    },
  },

  extraReducers: (builder) => {

    // API Request Started
    builder.addCase(createJob.pending, (state) => {
      state.createStatus = "loading";
      state.error = null;
    });

    // API Request Successful
    builder.addCase(createJob.fulfilled, (state, action) => {
      state.createStatus = "succeeded";

      state.jobs.unshift(action.payload);
    });

    // API Request Failed
    builder.addCase(createJob.rejected, (state, action) => {
      state.createStatus = "failed";

      state.error =
        action.payload ??
        action.error.message ??
        "Unable to create job";
    });
  },
});

// Export Actions
export const {
  resetCreateJobStatus,
} = jobsSlice.actions;

// Export Reducer
export default jobsSlice.reducer;
