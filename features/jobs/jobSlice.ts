import {
  createSlice,
  createAsyncThunk,
} from "@reduxjs/toolkit";

import axios from "axios";

import type {
  Job,
  CreateJobInput,
  CompanyJobsQuery,
  CompanyJobsResponse,
  JobPagination,
  UpdateJobInput,
} from "@/types/job";

import {
  createJob as createJobRequest,
  getCompanyJobs as getCompanyJobsRequest,
  updateJob as updateJobRequest,
  deleteJob as deleteJobRequest,
} from "@/services/jobs.service";

// Jobs State Structure
interface JobsState {
  jobs: Job[];

  // Create Job State
  createStatus: "idle" | "loading" | "succeeded" | "failed";

  // Fetch Company Jobs State
  fetchStatus: "idle" | "loading" | "succeeded" | "failed";

  // Update Job State
  updateStatus: "idle" | "loading" | "succeeded" | "failed";

  // Delete Job State
  deleteStatus: "idle" | "loading" | "succeeded" | "failed";

  // Pagination
  pagination: JobPagination | null;

  // Error Handling
  error: string | null;
  fetchError: string | null;
  updateError: string | null;
  deleteError: string | null;
}

// Initial State
const initialState: JobsState = {
  jobs: [],

  createStatus: "idle",
  fetchStatus: "idle",
  updateStatus: "idle",
  deleteStatus: "idle",

  pagination: null,

  error: null,
  fetchError: null,
  updateError: null,
  deleteError: null,
};

// CREATE JOB ASYNC THUNK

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

// FETCH COMPANY JOBS ASYNC THUNK

export const fetchCompanyJobs = createAsyncThunk<
  CompanyJobsResponse,
  CompanyJobsQuery,
  { rejectValue: string }
>(
  "jobs/fetchCompanyJobs",

  async (query, { rejectWithValue, signal }) => {
    try {
      const response = await getCompanyJobsRequest(
        query,
        signal
      );

      return response;

    } catch (error: unknown) {

      if (axios.isAxiosError<{ message?: string }>(error)) {
        return rejectWithValue(
          error.response?.data?.message ??
          "Unable to retrieve company jobs"
        );
      }

      return rejectWithValue(
        "Something went wrong while retrieving jobs"
      );
    }
  }
);

// UPDATE JOB ASYNC THUNK

export const updateJob = createAsyncThunk<
  Job,
  { jobId: string; data: UpdateJobInput },
  { rejectValue: string }
>(
  "jobs/updateJob",

  async ({ jobId, data }, { rejectWithValue, signal }) => {
    try {
      const response = await updateJobRequest(
        jobId,
        data,
        signal
      );

      return response.job;

    } catch (error: unknown) {

      if (axios.isAxiosError<{ message?: string }>(error)) {
        return rejectWithValue(
          error.response?.data?.message ??
          "Unable to update job"
        );
      }

      return rejectWithValue(
        "Something went wrong while updating the job"
      );
    }
  }
);

// DELETE JOB ASYNC THUNK

export const deleteJob = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>(
  "jobs/deleteJob",

  async (jobId, { rejectWithValue, signal }) => {
    try {
      const response = await deleteJobRequest(
        jobId,
        signal
      );

      if (!response.success) {
        return rejectWithValue(
          response.message || "Unable to delete job"
        );
      }

      return jobId;

    } catch (error: unknown) {

      if (axios.isAxiosError<{ message?: string }>(error)) {
        return rejectWithValue(
          error.response?.data?.message ??
          "Unable to delete job"
        );
      }

      return rejectWithValue(
        "Something went wrong while deleting the job"
      );
    }
  }
);

// JOBS SLICE

const jobsSlice = createSlice({
  name: "jobs",
  initialState,

  reducers: {

    // Reset Create Job Status
    resetCreateJobStatus: (state) => {
      state.createStatus = "idle";
      state.error = null;
    },

    // Reset Fetch Jobs Status
    resetFetchJobsStatus: (state) => {
      state.fetchStatus = "idle";
      state.fetchError = null;
    },

    // Reset Update Job Status
    resetUpdateJobStatus: (state) => {
      state.updateStatus = "idle";
      state.updateError = null;
    },

    // Reset Delete Job Status
    resetDeleteJobStatus: (state) => {
      state.deleteStatus = "idle";
      state.deleteError = null;
    },

  },

  extraReducers: (builder) => {

    // CREATE JOB

    builder.addCase(createJob.pending, (state) => {
      state.createStatus = "loading";
      state.error = null;
    });

    builder.addCase(createJob.fulfilled, (state, action) => {
      state.createStatus = "succeeded";

      state.jobs.unshift(action.payload);
    });

    builder.addCase(createJob.rejected, (state, action) => {
      state.createStatus = "failed";

      state.error =
        action.payload ??
        action.error.message ??
        "Unable to create job";
    });

    // FETCH COMPANY JOBS

    builder.addCase(fetchCompanyJobs.pending, (state) => {
      state.fetchStatus = "loading";
      state.fetchError = null;
    });

    builder.addCase(fetchCompanyJobs.fulfilled, (state, action) => {
      state.fetchStatus = "succeeded";

      state.jobs = action.payload.jobs;

      state.pagination = action.payload.pagination;
    });

    builder.addCase(fetchCompanyJobs.rejected, (state, action) => {

      if (action.meta.aborted) {
        state.fetchStatus = "idle";
        return;
      }

      state.fetchStatus = "failed";

      state.fetchError =
        action.payload ??
        action.error.message ??
        "Unable to retrieve company jobs";
    });

    // UPDATE JOB

    builder.addCase(updateJob.pending, (state) => {
      state.updateStatus = "loading";
      state.updateError = null;
    });

    builder.addCase(updateJob.fulfilled, (state, action) => {
      state.updateStatus = "succeeded";

      const updatedJob = action.payload;

      const index = state.jobs.findIndex(
        (job) => job._id === updatedJob._id
      );

      if (index !== -1) {
        state.jobs[index] = updatedJob;
      }
    });

    builder.addCase(updateJob.rejected, (state, action) => {

      if (action.meta.aborted) {
        state.updateStatus = "idle";
        return;
      }

      state.updateStatus = "failed";

      state.updateError =
        action.payload ??
        action.error.message ??
        "Unable to update job";
    });

    // DELETE JOB

    builder.addCase(deleteJob.pending, (state) => {
      state.deleteStatus = "loading";
      state.deleteError = null;
    });

    builder.addCase(deleteJob.fulfilled, (state, action) => {
      state.deleteStatus = "succeeded";

      // Remove deleted job from Redux Store
      state.jobs = state.jobs.filter(
        (job) => job._id !== action.payload
      );

      // Update pagination
      if (state.pagination && state.pagination.total > 0) {

        const total = state.pagination.total - 1;

        const totalPages = Math.ceil(
          total / state.pagination.limit
        );

        state.pagination = {
          ...state.pagination,
          total,
          totalPages,
          hasNextPage: state.pagination.page < totalPages,
          hasPreviousPage:
            state.pagination.page > 1 && total > 0,
        };
      }
    });

    builder.addCase(deleteJob.rejected, (state, action) => {

      if (action.meta.aborted) {
        state.deleteStatus = "idle";
        return;
      }

      state.deleteStatus = "failed";

      state.deleteError =
        action.payload ??
        action.error.message ??
        "Unable to delete job";
    });

  },
});

// Export Actions
export const {
  resetCreateJobStatus,
  resetFetchJobsStatus,
  resetUpdateJobStatus,
  resetDeleteJobStatus,
} = jobsSlice.actions;

// Export Reducer
export default jobsSlice.reducer;
