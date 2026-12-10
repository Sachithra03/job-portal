"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { z } from "zod";
import {
  AlertCircle,
  LoaderCircle,
  Mail,
  Pencil,
  Save,
  UserRound,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

import {
  resetProfileUpdateStatus,
  updateCandidateProfile,
} from "@/features/auth/authSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { AuthUser } from "@/types/auth";

const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters")
    .max(80, "Name is too long"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address")
    .max(254, "Email is too long"),
});

type ProfileFormValues = z.infer<typeof profileSchema>;
type ProfileFieldErrors = Partial<
  Record<keyof ProfileFormValues, string>
>;

function getFormValues(user: AuthUser): ProfileFormValues {
  return {
    name: user.name,
    email: user.email,
  };
}

function FieldError({
  id,
  message,
}: {
  id: string;
  message?: string;
}) {
  if (!message) {
    return null;
  }

  return (
    <p id={id} className="text-sm text-destructive" role="alert">
      {message}
    </p>
  );
}

export default function CandidateProfilePage() {
  const dispatch = useAppDispatch();
  const {
    user,
    status: authStatus,
    profileUpdateStatus,
    profileUpdateError,
  } = useAppSelector((state) => state.auth);

  const [isEditing, setIsEditing] = useState(false);
  const [formValues, setFormValues] = useState<ProfileFormValues>({
    name: "",
    email: "",
  });
  const [fieldErrors, setFieldErrors] =
    useState<ProfileFieldErrors>({});
  const [successMessage, setSuccessMessage] = useState<string | null>(
    null
  );

  const isSaving = profileUpdateStatus === "loading";

  useEffect(() => {
    dispatch(resetProfileUpdateStatus());
  }, [dispatch]);

  function handleEdit() {
    if (!user) return;

    setFormValues(getFormValues(user));
    setFieldErrors({});
    setSuccessMessage(null);
    dispatch(resetProfileUpdateStatus());
    setIsEditing(true);
  }

  function handleCancel() {
    if (user) {
      setFormValues(getFormValues(user));
    }

    setFieldErrors({});
    setSuccessMessage(null);
    dispatch(resetProfileUpdateStatus());
    setIsEditing(false);
  }

  function updateField<Key extends keyof ProfileFormValues>(
    field: Key,
    value: ProfileFormValues[Key]
  ) {
    setFormValues((previous) => ({
      ...previous,
      [field]: value,
    }));

    setFieldErrors((previous) => {
      if (!previous[field]) {
        return previous;
      }

      const nextErrors = { ...previous };
      delete nextErrors[field];
      return nextErrors;
    });

    setSuccessMessage(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setSuccessMessage(null);

    const validation = profileSchema.safeParse(formValues);

    if (!validation.success) {
      const nextErrors: ProfileFieldErrors = {};

      for (const issue of validation.error.issues) {
        const field = issue.path[0];

        if (field === "name" || field === "email") {
          nextErrors[field] ??= issue.message;
        }
      }

      setFieldErrors(nextErrors);
      return;
    }

    const result = await dispatch(updateCandidateProfile(validation.data));

    if (updateCandidateProfile.fulfilled.match(result)) {
      setIsEditing(false);
      setSuccessMessage(result.payload.message);
    }
  }

  if (authStatus === "loading") {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <Card>
          <CardContent className="space-y-5 p-6">
            <Skeleton className="h-8 w-full max-w-md" />
            <Skeleton className="h-8 w-full max-w-md" />
            <Skeleton className="h-8 w-24" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!user) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
          <AlertCircle className="h-10 w-10 text-destructive" />
          <div>
            <h1 className="font-semibold">Profile unavailable</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Please sign in again to view your profile.
            </p>
          </div>
          <Link
            href="/login"
            className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Go to Login
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
            My Profile
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage the personal information on your candidate account.
          </p>
        </div>

        {!isEditing && (
          <Button variant="outline" onClick={handleEdit}>
            <Pencil className="mr-2 h-4 w-4" />
            Edit Profile
          </Button>
        )}
      </div>

      {successMessage && (
        <p
          className="text-sm text-green-700 dark:text-green-400"
          role="status"
        >
          {successMessage}
        </p>
      )}

      {profileUpdateError && (
        <p className="text-sm text-destructive" role="alert">
          {profileUpdateError}
        </p>
      )}

      {!isEditing ? (
        <Card>
          <CardHeader>
            <CardTitle>Profile Information</CardTitle>
            <CardDescription>
              Your current account details.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-6 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <UserRound className="mt-0.5 h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Full Name</p>
                <p className="font-medium">{user.name}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Email</p>
                <p className="break-all font-medium">{user.email}</p>
              </div>
            </div>

            <div>
              <p className="text-xs text-muted-foreground">Account Type</p>
              <Badge variant="secondary" className="mt-1 capitalize">
                {user.role}
              </Badge>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Edit Profile</CardTitle>
            <CardDescription>
              Update your name or email address.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="max-w-xl space-y-5">
              <div className="space-y-2">
                <label htmlFor="profile-name" className="text-sm font-medium">
                  Full Name
                </label>
                <Input
                  id="profile-name"
                  value={formValues.name}
                  onChange={(event) =>
                    updateField("name", event.target.value)
                  }
                  autoComplete="name"
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={
                    fieldErrors.name ? "profile-name-error" : undefined
                  }
                  disabled={isSaving}
                />
                <FieldError
                  id="profile-name-error"
                  message={fieldErrors.name}
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="profile-email" className="text-sm font-medium">
                  Email Address
                </label>
                <Input
                  id="profile-email"
                  type="email"
                  value={formValues.email}
                  onChange={(event) =>
                    updateField("email", event.target.value)
                  }
                  autoComplete="email"
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={
                    fieldErrors.email ? "profile-email-error" : undefined
                  }
                  disabled={isSaving}
                />
                <FieldError
                  id="profile-email-error"
                  message={fieldErrors.email}
                />
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <Button type="submit" disabled={isSaving}>
                  {isSaving ? (
                    <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="mr-2 h-4 w-4" />
                  )}
                  {isSaving ? "Saving..." : "Save Changes"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCancel}
                  disabled={isSaving}
                >
                  <X className="mr-2 h-4 w-4" />
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
