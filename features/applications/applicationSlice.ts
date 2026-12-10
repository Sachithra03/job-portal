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
    CandidateApplication,
    CandidateApplicationStatistics,
    MyApplicationsQuery,
    MyApplicationsResponse,
} from "@/types/application";

import {
    getCompanyApplicants as getCompanyApplicantsRequest,
    updateApplicationStatus as updateApplicationStatusRequest,
    getMyApplications as getMyApplicationsRequest,
} from "@/services/applications.service";

// Applications State Structure
interface ApplicationsState {

    // Company Applications
    applications: CompanyApplication[];

    fetchStatus: "idle" | "loading" | "succeeded" | "failed";

    updateStatus: "idle" | "loading" | "succeeded" | "failed";

    updatingApplicationId: string | null;

    pagination: ApplicationPagination | null;

    fetchError: string | null;
    updateError: string | null;

    // Candidate Applications
    myApplications: CandidateApplication[];

    myApplicationsFetchStatus:
        | "idle"
        | "loading"
        | "succeeded"
        | "failed";

    myApplicationsFetchError: string | null;

    myApplicationsPagination: ApplicationPagination | null;

    myApplicationsStatistics:
        CandidateApplicationStatistics | null;
}

// Initial State
const initialState: ApplicationsState = {

    // Company
    applications: [],

    fetchStatus: "idle",
    updateStatus: "idle",

    updatingApplicationId: null,

    pagination: null,

    fetchError: null,
    updateError: null,

    // Candidate
    myApplications: [],

    myApplicationsFetchStatus: "idle",

    myApplicationsFetchError: null,

    myApplicationsPagination: null,

    myApplicationsStatistics: null,
};

// ========================================
// FETCH COMPANY APPLICANTS
// ========================================

export const fetchCompanyApplicants = createAsyncThunk<
    CompanyApplicantsResponse,
    CompanyApplicantsQuery,
    { rejectValue: string }
>(
    "applications/fetchCompanyApplicants",

    async (query, { rejectWithValue, signal }) => {
        try {
            return await getCompanyApplicantsRequest(
                query,
                signal
            );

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

// ========================================
// UPDATE APPLICATION STATUS
// ========================================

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

// ========================================
// FETCH CANDIDATE APPLICATIONS
// ========================================

export const fetchMyApplications = createAsyncThunk<
    MyApplicationsResponse,
    MyApplicationsQuery,
    { rejectValue: string }
>(
    "applications/fetchMyApplications",

    async (query, { rejectWithValue, signal }) => {
        try {
            const response = await getMyApplicationsRequest(
                query,
                signal
            );

            return response;

        } catch (error: unknown) {

            if (axios.isAxiosError<{ message?: string }>(error)) {
                return rejectWithValue(
                    error.response?.data?.message ??
                    "Unable to retrieve your applications"
                );
            }

            return rejectWithValue(
                "Something went wrong while retrieving your applications"
            );
        }
    }
);

// ========================================
// APPLICATIONS SLICE
// ========================================

const applicationsSlice = createSlice({
    name: "applications",
    initialState,

    reducers: {

        // Reset Company Fetch Status
        resetFetchApplicantsStatus: (state) => {
            state.fetchStatus = "idle";
            state.fetchError = null;
        },

        // Reset Update Status
        resetUpdateApplicationStatus: (state) => {
            state.updateStatus = "idle";
            state.updateError = null;
            state.updatingApplicationId = null;
        },

        // Reset Candidate Fetch Status
        resetMyApplicationsStatus: (state) => {
            state.myApplicationsFetchStatus = "idle";
            state.myApplicationsFetchError = null;
        },
    },

    extraReducers: (builder) => {

        // ====================================
        // COMPANY APPLICATIONS
        // ====================================

        builder.addCase(
            fetchCompanyApplicants.pending,
            (state) => {
                state.fetchStatus = "loading";
                state.fetchError = null;
            }
        );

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

        // ====================================
        // UPDATE APPLICATION STATUS
        // ====================================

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

                const application = state.applications.find(
                    (item) => item._id === updatedApplication._id
                );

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

        // ====================================
        // CANDIDATE APPLICATIONS
        // ====================================

        builder.addCase(
            fetchMyApplications.pending,
            (state) => {
                state.myApplicationsFetchStatus = "loading";
                state.myApplicationsFetchError = null;
            }
        );

        builder.addCase(
            fetchMyApplications.fulfilled,
            (state, action) => {
                state.myApplicationsFetchStatus = "succeeded";

                state.myApplications = action.payload.applications;

                state.myApplicationsPagination =
                    action.payload.pagination;

                state.myApplicationsStatistics =
                    action.payload.statistics;
            }
        );

        builder.addCase(
            fetchMyApplications.rejected,
            (state, action) => {

                if (action.meta.aborted) {
                    state.myApplicationsFetchStatus = "idle";
                    return;
                }

                state.myApplicationsFetchStatus = "failed";

                state.myApplicationsFetchError =
                    action.payload ??
                    action.error.message ??
                    "Unable to retrieve your applications";
            }
        );
    },
});

// Export Actions
export const {
    resetFetchApplicantsStatus,
    resetUpdateApplicationStatus,
    resetMyApplicationsStatus,
} = applicationsSlice.actions;

// Export Reducer
export default applicationsSlice.reducer;
