import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { AuthUser } from "@/types/auth";
import { stat } from "fs";

export type AuthStatus = 
    | "idle"
    | "loading"
    | "authenticated"
    | "unauthenticated";

//auth status structure
interface AuthState {
    user: AuthUser | null;
    status: AuthStatus;
}

//initial state
const initialState: AuthState = {
    user: null,
    status: "idle",
};

//create Auth Slice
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
    },
});

// Export actions
export const {
    setAuthLoading,
    setUser,
    clearUser
} = authSlice.actions;

// Export reducer
export default authSlice.reducer;