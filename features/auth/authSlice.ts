
import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";
import axios from "axios";

import type {
  AuthUser,
  LoginInput,
  LoginResponse,
  RegisterErrorResponse,
  RegisterInput,
  RegisterResponse,
  UpdateCandidateProfileInput,
  UpdateCandidateProfileResponse,
} from "@/types/auth";
import {
  getCurrentUserRequest,
  loginUserRequest,
  logoutUserRequest,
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
  loginStatus: "idle" | "loading" | "succeeded" | "failed";
  loginError: string | null;
  registrationStatus: "idle" | "loading" | "succeeded" | "failed";
  registrationError: string | null;
  profileUpdateStatus: "idle" | "loading" | "succeeded" | "failed";
  profileUpdateError: string | null;
  logoutStatus: "idle" | "loading" | "succeeded" | "failed";
  logoutError: string | null;
}

interface AuthRequestError {
  status?: number;
  message: string;
}

// Initial state
const initialState: AuthState = {
  user: null,
  status: "loading",
  loginStatus: "idle",
  loginError: null,
  registrationStatus: "idle",
  registrationError: null,
  profileUpdateStatus: "idle",
  profileUpdateError: null,
  logoutStatus: "idle",
  logoutError: null,
};

export const loginUser = createAsyncThunk<
  LoginResponse,
  LoginInput,
  { rejectValue: string }
>(
  "auth/loginUser",
  async (input, { rejectWithValue, signal }) => {
    try {
      return await loginUserRequest(input, signal);
    } catch (error: unknown) {
      if (axios.isAxiosError<RegisterErrorResponse>(error)) {
        return rejectWithValue(
          error.response?.data?.message ??
            "Unable to sign in with those credentials"
        );
      }

      return rejectWithValue("Something went wrong while signing in");
    }
  }
);

export const fetchCurrentUser = createAsyncThunk<
  AuthUser,
  void,
  { rejectValue: AuthRequestError }
>(
  "auth/fetchCurrentUser",
  async (_, { rejectWithValue, signal }) => {
    try {
      const response = await getCurrentUserRequest(signal);
      return response.user;
    } catch (error: unknown) {
      if (axios.isAxiosError<RegisterErrorResponse>(error)) {
        return rejectWithValue({
          status: error.response?.status,
          message:
            error.response?.data?.message ??
            "Unable to restore your session",
        });
      }

      return rejectWithValue({
        message: "Something went wrong while restoring your session",
      });
    }
  }
);

export const logoutUser = createAsyncThunk<
  string,
  void,
  { rejectValue: string }
>(
  "auth/logoutUser",
  async (_, { rejectWithValue, signal }) => {
    try {
      const response = await logoutUserRequest(signal);

      if (!response.success) {
        return rejectWithValue(response.message || "Unable to log out");
      }

      return response.message;
    } catch (error: unknown) {
      if (axios.isAxiosError<RegisterErrorResponse>(error)) {
        return rejectWithValue(
          error.response?.data?.message ?? "Unable to log out"
        );
      }

      return rejectWithValue("Something went wrong while logging out");
    }
  }
);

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

    resetLoginState: (state) => {
      state.loginStatus = "idle";
      state.loginError = null;
    },

    resetRegistrationState: (state) => {
      state.registrationStatus = "idle";
      state.registrationError = null;
    },

    resetProfileUpdateStatus: (state) => {
      state.profileUpdateStatus = "idle";
      state.profileUpdateError = null;
    },

    resetLogoutState: (state) => {
      state.logoutStatus = "idle";
      state.logoutError = null;
    },
  },

  extraReducers: (builder) => {
    builder.addCase(loginUser.pending, (state) => {
      state.loginStatus = "loading";
      state.loginError = null;
      state.status = "loading";
    });

    builder.addCase(loginUser.fulfilled, (state, action) => {
      state.user = action.payload.user;
      state.status = "authenticated";
      state.loginStatus = "succeeded";
      state.loginError = null;
    });

    builder.addCase(loginUser.rejected, (state, action) => {
      if (action.meta.aborted) {
        state.loginStatus = "idle";
        state.status = "unauthenticated";
        return;
      }

      state.user = null;
      state.status = "unauthenticated";
      state.loginStatus = "failed";
      state.loginError =
        action.payload ?? action.error.message ?? "Unable to sign in";
    });

    builder.addCase(fetchCurrentUser.pending, (state) => {
      state.status = "loading";
    });

    builder.addCase(fetchCurrentUser.fulfilled, (state, action) => {
      state.user = action.payload;
      state.status = "authenticated";
    });

    builder.addCase(fetchCurrentUser.rejected, (state, action) => {
      if (action.meta.aborted) {
        return;
      }

      state.user = null;
      state.status =
        action.payload?.status === 401 ? "unauthenticated" : "error";
    });

    builder.addCase(logoutUser.pending, (state) => {
      state.logoutStatus = "loading";
      state.logoutError = null;
    });

    builder.addCase(logoutUser.fulfilled, (state) => {
      state.user = null;
      state.status = "unauthenticated";
      state.logoutStatus = "succeeded";
      state.logoutError = null;
    });

    builder.addCase(logoutUser.rejected, (state, action) => {
      if (action.meta.aborted) {
        state.logoutStatus = "idle";
        return;
      }

      state.logoutStatus = "failed";
      state.logoutError =
        action.payload ?? action.error.message ?? "Unable to log out";
    });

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
  resetLoginState,
  resetRegistrationState,
  resetProfileUpdateStatus,
  resetLogoutState,
} = authSlice.actions;

// Export reducer
export default authSlice.reducer;
