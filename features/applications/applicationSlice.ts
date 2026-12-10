import {
    createSlice,
    createAsyncThunk,
} from "@reduxjs/toolkit";

import axios from "axios";

import type {
    CompanyApplication,
    CompanyApplicantsQuery,
    CompanyApplicantsResponse,
    ApplicationPagination,
    UpdateApplicationStatusInput,
    UpdatedApplication,
} from "@/types/application";

import {
    getCompanyApplicants as getCompanyApplicantsRequest,
    updateApplicationStatus as updateApplicationStatusRequest,
} from "@/services/applications.service";

// Applications State Structure
interface ApplicationsState {
    applications: CompanyApplication[];

    // Fetch Applicants State
    fetchStatus: "idle" | "loading" | "succeeded" | "failed";

    // Update Application Status
    updateStatus: "idle" | "loading" | "succeeded" | "failed";

    // Currently Updating Application
    updatingApplicationId: string | null;

    // Pagination
    pagination: ApplicationPagination | null;

    // Error Handling
    fetchError: string | null;
    updateError: string | null;
}

// Initial State
const initialState: ApplicationsState = {
    applications: [],

    fetchStatus: "idle",
    updateStatus: "idle",

    updatingApplicationId: null,

    pagination: null,

    fetchError: null,
    updateError: null,
};

// FETCH COMPANY APPLICANTS ASYNC THUNK

export const fetchCompanyApplicants = createAsyncThunk<
    CompanyApplicantsResponse,
    CompanyApplicantsQuery,
    { rejectValue: string }
>(
    "applications/fetchCompanyApplicants",

    async (query, { rejectWithValue, signal }) => {
        try {
            const response = await getCompanyApplicantsRequest(
                query,
                signal
            );

            return response;

        } catch (error: unknown) {

            if (axios.isAxiosError<{ message?: string }>(error)) {
                return rejectWithValue(
                    error.response?.data?.message ??
                    "Unable to retrieve company applicants"
                );
            }

            return rejectWithValue(
                "Something went wrong while retrieving applicants"
            );
        }
    }
);

// UPDATE APPLICATION STATUS ASYNC THUNK

export const updateApplicationStatus = createAsyncThunk<
    UpdatedApplication,
    {
        applicationId: string;
        data: UpdateApplicationStatusInput;
    },
    { rejectValue: string }
>(
    "applications/updateApplicationStatus",

    async (
        { applicationId, data },
        { rejectWithValue, signal }
    ) => {
        try {
            const response = await updateApplicationStatusRequest(
                applicationId,
                data,
                signal
            );

            return response.application;

        } catch (error: unknown) {

            if (axios.isAxiosError<{ message?: string }>(error)) {
                return rejectWithValue(
                    error.response?.data?.message ??
                    "Unable to update application status"
                );
            }

            return rejectWithValue(
                "Something went wrong while updating application status"
            );
        }
    }
);

// APPLICATIONS SLICE

const applicationsSlice = createSlice({
    name: "applications",
    initialState,

    reducers: {

        // Reset Fetch Applicants Status
        resetFetchApplicantsStatus: (state) => {
            state.fetchStatus = "idle";
            state.fetchError = null;
        },

        // Reset Update Application Status
        resetUpdateApplicationStatus: (state) => {
            state.updateStatus = "idle";
            state.updateError = null;
            state.updatingApplicationId = null;
        },

    },

    extraReducers: (builder) => {

        // FETCH COMPANY APPLICANTS

        builder.addCase(fetchCompanyApplicants.pending, (state) => {
            state.fetchStatus = "loading";
            state.fetchError = null;
        });

        builder.addCase(
            fetchCompanyApplicants.fulfilled,
            (state, action) => {
                state.fetchStatus = "succeeded";

                state.applications = action.payload.applications;

                state.pagination = action.payload.pagination;
            }
        );

        builder.addCase(
            fetchCompanyApplicants.rejected,
            (state, action) => {

                if (action.meta.aborted) {
                    state.fetchStatus = "idle";
                    return;
                }

                state.fetchStatus = "failed";

                state.fetchError =
                    action.payload ??
                    action.error.message ??
                    "Unable to retrieve company applicants";
            }
        );

        // UPDATE APPLICATION STATUS

        builder.addCase(
            updateApplicationStatus.pending,
            (state, action) => {
                state.updateStatus = "loading";
                state.updateError = null;

                state.updatingApplicationId =
                    action.meta.arg.applicationId;
            }
        );

        builder.addCase(
            updateApplicationStatus.fulfilled,
            (state, action) => {
                state.updateStatus = "succeeded";
                state.updatingApplicationId = null;

                const updatedApplication = action.payload;

                // Find existing application
                const application = state.applications.find(
                    (item) => item._id === updatedApplication._id
                );

                // Update only changed fields.
                // Preserve populated job and candidate objects.
                if (application) {
                    application.status = updatedApplication.status;
                    application.updatedAt = updatedApplication.updatedAt;
                }
            }
        );

        builder.addCase(
            updateApplicationStatus.rejected,
            (state, action) => {

                if (action.meta.aborted) {
                    state.updateStatus = "idle";
                    state.updatingApplicationId = null;
                    return;
                }

                state.updateStatus = "failed";
                state.updatingApplicationId = null;

                state.updateError =
                    action.payload ??
                    action.error.message ??
                    "Unable to update application status";
            }
        );

    },
});

// Export Actions
export const {
    resetFetchApplicantsStatus,
    resetUpdateApplicationStatus,
} = applicationsSlice.actions;

// Export Reducer
export default applicationsSlice.reducer;
