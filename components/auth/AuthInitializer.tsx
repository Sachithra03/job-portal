"use client";

import { useEffect } from "react";
import axios from "axios";

import api from "@/lib/axios";

import {
  setAuthLoading,
  setUser,
  clearUser,
  setAuthError,
} from "@/features/auth/authSlice";

import { useAppDispatch } from "@/store/hooks";
import type { AuthUser } from "@/types/auth";

interface MeResponse {
  success: boolean;
  message: string;
  user: AuthUser;
}

export default function AuthInitializer() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const controller = new AbortController();

    const restoreSession = async () => {
      dispatch(setAuthLoading());

      try {
        // Request current authenticated user
        const response = await api.get<MeResponse>(
          "/auth/me",
          {
            signal: controller.signal,
          }
        );

        dispatch(setUser(response.data.user));

      } catch (error) {
        // Ignore cancelled requests
        if (controller.signal.aborted) {
          return;
        }

        // No valid authentication session then clear
        if (
          axios.isAxiosError(error) &&
          error.response?.status === 401
        ) {
          dispatch(clearUser());
          return;
        }

        dispatch(setAuthError());
      }
    };

    restoreSession();

    // Cancel request when component unmounts
    return () => {
      controller.abort();
    };
  }, [dispatch]);

  return null;
}
