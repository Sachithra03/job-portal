"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import api from "@/lib/axios";
import { useAppDispatch } from "@/store/hooks";
import { clearUser } from "@/features/auth/authSlice";

import { Button } from "@/components/ui/button";

export default function LogoutButton() {
  const dispatch = useAppDispatch();
  const router = useRouter();

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogout = async () => {
    try {
      setIsLoading(true);
      setError(null);

      //  Call Logout API
      await api.post("/auth/logout");

      //  Clear Redux authentication state
      dispatch(clearUser());

      //  Redirect to Login page
      router.replace("/login");
      router.refresh();

    } catch (error) {
      console.error("Logout failed:", error);

      setError("Logout failed. Please try again.");

    } finally {
      setIsLoading(false);
    }
  };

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

      {error && (
        <p className="text-sm text-red-500" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
