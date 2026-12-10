
import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";
import axios from "axios";

import type {
  AuthUser,
  RegisterErrorResponse,
  RegisterInput,
  RegisterResponse,
  UpdateCandidateProfileInput,
  UpdateCandidateProfileResponse,
} from "@/types/auth";
import {
  registerUserRequest,
  updateCandidateProfileRequest,
} from "@/services/auth.service";

// Authentication status
export type AuthStatus =
  | "idle"
  | "loading"
  | "authenticated"
  | "unauthenticated"
  | "error";

// Auth state structure
interface AuthState {
  user: AuthUser | null;
  status: AuthStatus;
  registrationStatus: "idle" | "loading" | "succeeded" | "failed";
  registrationError: string | null;
  profileUpdateStatus: "idle" | "loading" | "succeeded" | "failed";
  profileUpdateError: string | null;
}

// Initial state
const initialState: AuthState = {
  user: null,
  status: "loading",
  registrationStatus: "idle",
  registrationError: null,
  profileUpdateStatus: "idle",
  profileUpdateError: null,
};

export const registerUser = createAsyncThunk<
  RegisterResponse,
  RegisterInput,
  { rejectValue: string }
>(
  "auth/registerUser",
  async (input, { rejectWithValue, signal }) => {
    try {
      return await registerUserRequest(input, signal);
    } catch (error: unknown) {
      if (axios.isAxiosError<RegisterErrorResponse>(error)) {
        // Combine backend field errors so the form can show one clear message.
        const validationMessages = error.response?.data?.errors
          ?.map((item) => item.message)
          .filter(Boolean);

        return rejectWithValue(
          validationMessages?.length
            ? validationMessages.join(" ")
            : error.response?.data?.message ??
                "Unable to create your account"
        );
      }

      return rejectWithValue(
        "Something went wrong while creating your account"
      );
    }
  }
);

export const updateCandidateProfile = createAsyncThunk<
  UpdateCandidateProfileResponse,
  UpdateCandidateProfileInput,
  { rejectValue: string }
>(
  "auth/updateCandidateProfile",
  async (input, { rejectWithValue, signal }) => {
    try {
      return await updateCandidateProfileRequest(input, signal);
    } catch (error: unknown) {
      if (axios.isAxiosError<RegisterErrorResponse>(error)) {
        const validationMessages = error.response?.data?.errors
          ?.map((item) => item.message)
          .filter(Boolean);

        return rejectWithValue(
          validationMessages?.length
            ? validationMessages.join(" ")
            : error.response?.data?.message ??
                "Unable to update your profile"
        );
      }

      return rejectWithValue(
        "Something went wrong while updating your profile"
      );
    }
  }
);

// Create Auth Slice
const authSlice = createSlice({
  name: "auth",
  initialState,

  reducers: {
    setAuthLoading: (state) => {
      state.status = "loading";
    },

    setUser: (state, action: PayloadAction<AuthUser>) => {
      state.user = action.payload;
      state.status = "authenticated";
    },

    clearUser: (state) => {
      state.user = null;
      state.status = "unauthenticated";
    },

    setAuthError: (state) => {
      state.user = null;
      state.status = "error";
    },

    resetRegistrationState: (state) => {
      state.registrationStatus = "idle";
      state.registrationError = null;
    },

    resetProfileUpdateStatus: (state) => {
      state.profileUpdateStatus = "idle";
      state.profileUpdateError = null;
    },
  },

  extraReducers: (builder) => {
    builder.addCase(registerUser.pending, (state) => {
      state.registrationStatus = "loading";
      state.registrationError = null;
    });

    builder.addCase(registerUser.fulfilled, (state, action) => {
      // Registration also logs the user in because the API sets the JWT cookie.
      state.user = action.payload.user;
      state.status = "authenticated";
      state.registrationStatus = "succeeded";
      state.registrationError = null;
    });

    builder.addCase(registerUser.rejected, (state, action) => {
      if (action.meta.aborted) {
        state.registrationStatus = "idle";
        return;
      }

      state.registrationStatus = "failed";
      state.registrationError =
        action.payload ??
        action.error.message ??
        "Unable to create your account";
    });

    builder.addCase(updateCandidateProfile.pending, (state) => {
      state.profileUpdateStatus = "loading";
      state.profileUpdateError = null;
    });

    builder.addCase(updateCandidateProfile.fulfilled, (state, action) => {
      state.user = action.payload.user;
      state.status = "authenticated";
      state.profileUpdateStatus = "succeeded";
      state.profileUpdateError = null;
    });

    builder.addCase(updateCandidateProfile.rejected, (state, action) => {
      if (action.meta.aborted) {
        state.profileUpdateStatus = "idle";
        return;
      }

      state.profileUpdateStatus = "failed";
      state.profileUpdateError =
        action.payload ??
        action.error.message ??
        "Unable to update your profile";
    });
  },
});

// Export actions
export const {
  setAuthLoading,
  setUser,
  clearUser,
  setAuthError,
  resetRegistrationState,
  resetProfileUpdateStatus,
} = authSlice.actions;

// Export reducer
export default authSlice.reducer;
