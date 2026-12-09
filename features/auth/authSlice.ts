
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { AuthUser } from "@/types/auth";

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
}

// Initial state
const initialState: AuthState = {
  user: null,
  status: "loading",
};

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
  },
});

// Export actions
export const {
  setAuthLoading,
  setUser,
  clearUser,
  setAuthError,
} = authSlice.actions;

// Export reducer
export default authSlice.reducer;
