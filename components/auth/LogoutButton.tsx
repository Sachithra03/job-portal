"use client";

import { useRouter } from "next/navigation";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  logoutUser,
  resetLogoutState,
} from "@/features/auth/authSlice";

import { Button } from "@/components/ui/button";

export default function LogoutButton() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { logoutStatus, logoutError } = useAppSelector(
    (state) => state.auth
  );

  const handleLogout = async () => {
    dispatch(resetLogoutState());

    const result = await dispatch(logoutUser());

    if (logoutUser.fulfilled.match(result)) {
      //  Redirect to Login page
      router.replace("/login");
      router.refresh();
    }
  };

  const isLoading = logoutStatus === "loading";

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="destructive"
        onClick={handleLogout}
        disabled={isLoading}
      >
        {isLoading ? "Logging out..." : "Logout"}
      </Button>

      {logoutError && (
        <p className="text-sm text-red-500" role="alert">
          {logoutError}
        </p>
      )}
    </div>
  );
}
