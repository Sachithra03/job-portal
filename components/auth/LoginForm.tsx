"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";

import api from "@/lib/axios";
import type { AuthUser } from "@/types/auth";

import { useAppDispatch } from "@/store/hooks";
import { setUser } from "@/features/auth/authSlice";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface LoginResponse {
  success: boolean;
  message: string;
  user: AuthUser;
}

export default function LoginForm() {
  const router = useRouter();
  const dispatch = useAppDispatch();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setIsLoading(true);
    setError("");

    try {
      // Call Login API
      const response = await api.post<LoginResponse>(
        "/auth/login",
        {
          email,
          password,
        }
      );

      //  Get authenticated user
      const user = response.data.user;

      // Update Redux Store
      dispatch(setUser(user));

      //  Redirect according to user role
      if (user.role === "candidate") {
        router.replace("/candidate/dashboard");
      } else {
        router.replace("/company/dashboard");
      }

    } catch (err: unknown) {
      if (axios.isAxiosError<{ message?: string }>(err)) {
        setError(
          err.response?.data?.message ??
          "Unable to connect to the server"
        );
      } else {
        setError("Something went wrong. Please try again.");
      }

    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <div className="w-full max-w-md space-y-6 rounded-xl border bg-background p-8 shadow-sm">

        <div className="space-y-2 text-center">
          <h1 className="text-3xl font-bold">
            Welcome Back
          </h1>

          <p className="text-sm text-muted-foreground">
            Sign in to your Job Portal account
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium">
              Email Address
            </label>

            <Input
              id="email"
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              required
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="password" className="text-sm font-medium">
              Password
            </label>

            <Input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          {error && (
            <p className="text-sm text-red-500" role="alert">
              {error}
            </p>
          )}

          <Button
            type="submit"
            className="w-full"
            disabled={isLoading}
          >
            {isLoading ? "Signing in..." : "Sign In"}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            Don&apos;t have an account?{" "}
            <Link
              href="/register"
              className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
            >
              Register here
            </Link>
          </p>

        </form>

      </div>
    </main>
  );
}
