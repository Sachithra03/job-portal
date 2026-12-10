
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
} from "@/types/auth";
import { registerUserRequest } from "@/services/auth.service";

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
}

// Initial state
const initialState: AuthState = {
  user: null,
  status: "loading",
  registrationStatus: "idle",
  registrationError: null,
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
  },
});

// Export actions
export const {
  setAuthLoading,
  setUser,
  clearUser,
  setAuthError,
  resetRegistrationState,
} = authSlice.actions;

// Export reducer
export default authSlice.reducer;
