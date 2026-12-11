"use client";

import { useEffect } from "react";

import {
  fetchCurrentUser,
} from "@/features/auth/authSlice";

import { useAppDispatch } from "@/store/hooks";

export default function AuthInitializer() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const request = dispatch(fetchCurrentUser());

    return () => {
      request.abort();
    };
  }, [dispatch]);

  return null;
}
