"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { z } from "zod";
import {
  AlertCircle,
  Building2,
  Globe2,
  LoaderCircle,
  Mail,
  MapPin,
  Pencil,
  Phone,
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
import { Textarea } from "@/components/ui/textarea";

import {
  resetProfileUpdateStatus,
  updateCandidateProfile,
} from "@/features/auth/authSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { AuthUser } from "@/types/auth";

const companyProfileSchema = z.object({
  companyName: z
    .string()
    .trim()
    .min(2, "Company name must contain at least 2 characters")
    .max(120, "Company name is too long"),
  name: z
    .string()
    .trim()
    .min(2, "Contact person name must contain at least 2 characters")
    .max(80, "Contact person name is too long"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address")
    .max(254, "Email is too long"),
  phone: z.string().trim().max(30, "Phone number is too long"),
  location: z.string().trim().max(120, "Location is too long"),
  companyDescription: z
    .string()
    .trim()
    .max(2000, "Company description is too long"),
  companyWebsite: z
    .string()
    .trim()
    .max(2048, "Company website is too long")
    .refine(
      (value) => value === "" || z.string().url().safeParse(value).success,
      "Enter a valid website URL"
    ),
});

type CompanyProfileFormValues = z.infer<typeof companyProfileSchema>;
type CompanyFieldErrors = Partial<
  Record<keyof CompanyProfileFormValues, string>
>;

function getFormValues(user: AuthUser): CompanyProfileFormValues {
  return {
    companyName: user.companyName ?? "",
    name: user.name,
    email: user.email,
    phone: user.phone ?? "",
    location: user.location ?? "",
    companyDescription: user.companyDescription ?? "",
    companyWebsite: user.companyWebsite ?? "",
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

export default function CompanyProfilePage() {
  const dispatch = useAppDispatch();
  const {
    user,
    status: authStatus,
    profileUpdateStatus,
    profileUpdateError,
  } = useAppSelector((state) => state.auth);

  const [isEditing, setIsEditing] = useState(false);
  const [formValues, setFormValues] =
    useState<CompanyProfileFormValues>({
      companyName: "",
      name: "",
      email: "",
      phone: "",
      location: "",
      companyDescription: "",
      companyWebsite: "",
    });
  const [fieldErrors, setFieldErrors] =
    useState<CompanyFieldErrors>({});
  const [successMessage, setSuccessMessage] = useState<string | null>(
    null
  );

  const isSaving = profileUpdateStatus === "loading";

  useEffect(() => {
    dispatch(resetProfileUpdateStatus());
  }, [dispatch]);

  function handleEdit() {
    if (!user || user.role !== "company") return;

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

  function updateField<Key extends keyof CompanyProfileFormValues>(
    field: Key,
    value: CompanyProfileFormValues[Key]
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

    const validation = companyProfileSchema.safeParse(formValues);

    if (!validation.success) {
      const nextErrors: CompanyFieldErrors = {};

      for (const issue of validation.error.issues) {
        const field = issue.path[0];

        if (typeof field === "string" && field in formValues) {
          const fieldName = field as keyof CompanyProfileFormValues;
          nextErrors[fieldName] ??= issue.message;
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
        <Skeleton className="h-10 w-52" />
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

  if (!user || user.role !== "company") {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
          <AlertCircle className="h-10 w-10 text-destructive" />
          <div>
            <h1 className="font-semibold">Profile unavailable</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Please sign in again to view your company profile.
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
            Company Profile
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage the information candidates see about your company.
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
            <CardTitle>Company Information</CardTitle>
            <CardDescription>
              Your current company profile details.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-6 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <Building2 className="mt-0.5 h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Company Name</p>
                <p className="font-medium">
                  {user.companyName || "Not provided"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <UserRound className="mt-0.5 h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">
                  Contact Person Name
                </p>
                <p className="font-medium">{user.name}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Email Address</p>
                <p className="break-all font-medium">{user.email}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Phone Number</p>
                <p className="font-medium">{user.phone || "Not provided"}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Location</p>
                <p className="font-medium">
                  {user.location || "Not provided"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Globe2 className="mt-0.5 h-5 w-5 text-muted-foreground" />
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Website</p>
                {user.companyWebsite ? (
                  <a
                    href={user.companyWebsite}
                    target="_blank"
                    rel="noreferrer"
                    className="break-all font-medium text-primary hover:underline"
                  >
                    {user.companyWebsite}
                  </a>
                ) : (
                  <p className="font-medium">Not provided</p>
                )}
              </div>
            </div>

            <div className="sm:col-span-2">
              <p className="text-xs text-muted-foreground">
                Company Description
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                {user.companyDescription || "Not provided"}
              </p>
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
            <CardTitle>Edit Company Profile</CardTitle>
            <CardDescription>
              Update the details candidates see about your company.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid gap-5 md:grid-cols-2">
                <div className="space-y-2">
                  <label htmlFor="company-name" className="text-sm font-medium">
                    Company Name
                  </label>
                  <Input
                    id="company-name"
                    value={formValues.companyName}
                    onChange={(event) =>
                      updateField("companyName", event.target.value)
                    }
                    autoComplete="organization"
                    aria-invalid={Boolean(fieldErrors.companyName)}
                    aria-describedby={
                      fieldErrors.companyName
                        ? "company-name-error"
                        : undefined
                    }
                    disabled={isSaving}
                  />
                  <FieldError
                    id="company-name-error"
                    message={fieldErrors.companyName}
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="contact-name" className="text-sm font-medium">
                    Contact Person Name
                  </label>
                  <Input
                    id="contact-name"
                    value={formValues.name}
                    onChange={(event) =>
                      updateField("name", event.target.value)
                    }
                    autoComplete="name"
                    aria-invalid={Boolean(fieldErrors.name)}
                    aria-describedby={
                      fieldErrors.name ? "contact-name-error" : undefined
                    }
                    disabled={isSaving}
                  />
                  <FieldError
                    id="contact-name-error"
                    message={fieldErrors.name}
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="company-email" className="text-sm font-medium">
                    Email Address
                  </label>
                  <Input
                    id="company-email"
                    type="email"
                    value={formValues.email}
                    onChange={(event) =>
                      updateField("email", event.target.value)
                    }
                    autoComplete="email"
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={
                      fieldErrors.email ? "company-email-error" : undefined
                    }
                    disabled={isSaving}
                  />
                  <FieldError
                    id="company-email-error"
                    message={fieldErrors.email}
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="company-phone" className="text-sm font-medium">
                    Phone Number
                  </label>
                  <Input
                    id="company-phone"
                    type="tel"
                    value={formValues.phone}
                    onChange={(event) =>
                      updateField("phone", event.target.value)
                    }
                    autoComplete="tel"
                    aria-invalid={Boolean(fieldErrors.phone)}
                    aria-describedby={
                      fieldErrors.phone ? "company-phone-error" : undefined
                    }
                    disabled={isSaving}
                  />
                  <FieldError
                    id="company-phone-error"
                    message={fieldErrors.phone}
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="company-location" className="text-sm font-medium">
                    Company Location
                  </label>
                  <Input
                    id="company-location"
                    value={formValues.location}
                    onChange={(event) =>
                      updateField("location", event.target.value)
                    }
                    autoComplete="street-address"
                    aria-invalid={Boolean(fieldErrors.location)}
                    aria-describedby={
                      fieldErrors.location ? "company-location-error" : undefined
                    }
                    disabled={isSaving}
                  />
                  <FieldError
                    id="company-location-error"
                    message={fieldErrors.location}
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="company-website" className="text-sm font-medium">
                    Company Website
                  </label>
                  <Input
                    id="company-website"
                    type="url"
                    placeholder="https://example.com"
                    value={formValues.companyWebsite}
                    onChange={(event) =>
                      updateField("companyWebsite", event.target.value)
                    }
                    autoComplete="url"
                    aria-invalid={Boolean(fieldErrors.companyWebsite)}
                    aria-describedby={
                      fieldErrors.companyWebsite
                        ? "company-website-error"
                        : undefined
                    }
                    disabled={isSaving}
                  />
                  <FieldError
                    id="company-website-error"
                    message={fieldErrors.companyWebsite}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="company-description" className="text-sm font-medium">
                  Company Description
                </label>
                <Textarea
                  id="company-description"
                  rows={6}
                  value={formValues.companyDescription}
                  onChange={(event) =>
                    updateField("companyDescription", event.target.value)
                  }
                  aria-invalid={Boolean(fieldErrors.companyDescription)}
                  aria-describedby={
                    fieldErrors.companyDescription
                      ? "company-description-error"
                      : undefined
                  }
                  disabled={isSaving}
                />
                <FieldError
                  id="company-description-error"
                  message={fieldErrors.companyDescription}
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
