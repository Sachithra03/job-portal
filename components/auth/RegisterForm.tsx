"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { z } from "zod";
import {
  Building2,
  Eye,
  EyeOff,
  LoaderCircle,
  UserRound,
} from "lucide-react";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  registerUser,
  resetRegistrationState,
} from "@/features/auth/authSlice";
import type { RegisterInput, UserRole } from "@/types/auth";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// Keep the client checks close to the rules used by the registration API.
const registerSchema = z
  .object({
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
    password: z
      .string()
      .min(8, "Password must contain at least 8 characters")
      .max(72, "Password is too long"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
    role: z.enum(["candidate", "company"]),
    companyName: z
      .string()
      .trim()
      .max(120, "Company name is too long")
      .optional(),
    phone: z
      .string()
      .trim()
      .max(30, "Phone number is too long")
      .optional(),
    location: z
      .string()
      .trim()
      .max(120, "Location is too long")
      .optional(),
    companyWebsite: z.preprocess(
      (value) =>
        typeof value === "string" && value.trim() === ""
          ? undefined
          : value,
      z.string().trim().max(2048, "Website URL is too long").url("Enter a valid website URL").optional()
    ),
  })
  .superRefine((values, context) => {
    if (values.password !== values.confirmPassword) {
      context.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "Passwords do not match",
      });
    }

    if (values.role === "company" && !values.companyName?.trim()) {
      context.addIssue({
        code: "custom",
        path: ["companyName"],
        message: "Company name is required",
      });
    }

    if (values.role === "company" && !values.phone?.trim()) {
      context.addIssue({
        code: "custom",
        path: ["phone"],
        message: "Phone number is required",
      });
    }

    if (values.role === "company" && !values.location?.trim()) {
      context.addIssue({
        code: "custom",
        path: ["location"],
        message: "Location is required",
      });
    }
  });

type RegisterFormValues = z.infer<typeof registerSchema>;
type FieldErrors = Partial<Record<keyof RegisterFormValues, string>>;

function getEmptyFormValues(role: UserRole): RegisterFormValues {
  return {
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    role,
    companyName: "",
    phone: "",
    location: "",
    companyWebsite: "",
  };
}

interface FieldErrorProps {
  id: string;
  message?: string;
}

function FieldError({ id, message }: FieldErrorProps) {
  if (!message) {
    return null;
  }

  return (
    <p id={id} className="text-sm text-destructive" role="alert">
      {message}
    </p>
  );
}

export default function RegisterForm() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { registrationStatus, registrationError } = useAppSelector(
    (state) => state.auth
  );

  const [formValues, setFormValues] = useState<RegisterFormValues>(() =>
    getEmptyFormValues("candidate")
  );
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const isLoading = registrationStatus === "loading";

  useEffect(() => {
    dispatch(resetRegistrationState());
  }, [dispatch]);

  function updateField<Key extends keyof RegisterFormValues>(
    field: Key,
    value: RegisterFormValues[Key]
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

    setSuccessMessage("");
  }

  function handleRoleChange(role: UserRole) {
    if (formValues.role === role) {
      return;
    }

    // A role switch starts a fresh form for the new account type.
    setFormValues(getEmptyFormValues(role));
    setFieldErrors({});
    setShowPassword(false);
    setShowConfirmPassword(false);
    setSuccessMessage("");
    dispatch(resetRegistrationState());
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    dispatch(resetRegistrationState());
    setFieldErrors({});
    setSuccessMessage("");

    const validation = registerSchema.safeParse(formValues);

    if (!validation.success) {
      const nextErrors: FieldErrors = {};

      for (const issue of validation.error.issues) {
        const field = issue.path[0];

        if (typeof field === "string" && field in formValues) {
          const fieldName = field as keyof RegisterFormValues;
          nextErrors[fieldName] ??= issue.message;
        }
      }

      setFieldErrors(nextErrors);
      return;
    }

    const values = validation.data;
    const input: RegisterInput = {
      name: values.name,
      email: values.email,
      password: values.password,
      role: values.role,
      ...(values.role === "company" && values.companyName
        ? {
            companyName: values.companyName,
            phone: values.phone,
            location: values.location,
            ...(values.companyWebsite
              ? { companyWebsite: values.companyWebsite }
              : {}),
          }
        : {}),
    };

    // The API sets the JWT cookie, so registration also starts the session.
    const result = await dispatch(registerUser(input));

    if (registerUser.fulfilled.match(result)) {
      setSuccessMessage("Registration successful. Redirecting...");

      router.replace(
        result.payload.user.role === "candidate"
          ? "/candidate/dashboard"
          : "/company/dashboard"
      );
    }
  }

  const passwordInputType = showPassword ? "text" : "password";
  const confirmPasswordInputType = showConfirmPassword
    ? "text"
    : "password";

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <div className="w-full max-w-md space-y-6 rounded-xl border bg-background p-8 shadow-sm">
        <div className="space-y-2 text-center">
          <h1 className="text-3xl font-bold">Create an Account</h1>
          <p className="text-sm text-muted-foreground">
            Join the Job Portal as a candidate or company
          </p>
        </div>

        <div
          className="flex flex-col gap-3 sm:flex-row"
          role="radiogroup"
          aria-label="Account type"
        >
          <Button
            type="button"
            variant={formValues.role === "candidate" ? "default" : "outline"}
            className="h-auto flex-1 justify-start p-4 text-left"
            role="radio"
            aria-checked={formValues.role === "candidate"}
            onClick={() => handleRoleChange("candidate")}
            disabled={isLoading}
          >
            <UserRound className="mr-2 h-4 w-4" />
            <span>
              <span className="block font-semibold">Candidate</span>
              <span className="block text-xs opacity-80">
                Find your next opportunity
              </span>
            </span>
          </Button>

          <Button
            type="button"
            variant={formValues.role === "company" ? "default" : "outline"}
            className="h-auto flex-1 justify-start p-4 text-left"
            role="radio"
            aria-checked={formValues.role === "company"}
            onClick={() => handleRoleChange("company")}
            disabled={isLoading}
          >
            <Building2 className="mr-2 h-4 w-4" />
            <span>
              <span className="block font-semibold">Company</span>
              <span className="block text-xs opacity-80">
                Find great candidates
              </span>
            </span>
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div className="space-y-2">
            <label htmlFor="name" className="text-sm font-medium">
              {formValues.role === "company"
                ? "Contact Person / Full Name"
                : "Full Name"}
            </label>
            <Input
              id="name"
              type="text"
              placeholder="Enter your full name"
              value={formValues.name}
              onChange={(event) => updateField("name", event.target.value)}
              autoComplete="name"
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? "name-error" : undefined}
              disabled={isLoading}
            />
            <FieldError id="name-error" message={fieldErrors.name} />
          </div>

          {formValues.role === "company" && (
            <div className="space-y-2">
              <label htmlFor="companyName" className="text-sm font-medium">
                Company Name
              </label>
              <Input
                id="companyName"
                type="text"
                placeholder="Enter your company name"
                value={formValues.companyName ?? ""}
                onChange={(event) =>
                  updateField("companyName", event.target.value)
                }
                autoComplete="organization"
                aria-invalid={Boolean(fieldErrors.companyName)}
                aria-describedby={
                  fieldErrors.companyName ? "company-name-error" : undefined
                }
                disabled={isLoading}
              />
              <FieldError
                id="company-name-error"
                message={fieldErrors.companyName}
              />
            </div>
          )}

          {formValues.role === "company" && (
            <>
              <div className="space-y-2">
                <label htmlFor="phone" className="text-sm font-medium">
                  Phone Number
                </label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="Enter your phone number"
                  value={formValues.phone ?? ""}
                  onChange={(event) => updateField("phone", event.target.value)}
                  autoComplete="tel"
                  aria-invalid={Boolean(fieldErrors.phone)}
                  aria-describedby={
                    fieldErrors.phone ? "phone-error" : undefined
                  }
                  disabled={isLoading}
                />
                <FieldError id="phone-error" message={fieldErrors.phone} />
              </div>

              <div className="space-y-2">
                <label htmlFor="location" className="text-sm font-medium">
                  Location
                </label>
                <Input
                  id="location"
                  type="text"
                  placeholder="Enter your company location"
                  value={formValues.location ?? ""}
                  onChange={(event) =>
                    updateField("location", event.target.value)
                  }
                  autoComplete="street-address"
                  aria-invalid={Boolean(fieldErrors.location)}
                  aria-describedby={
                    fieldErrors.location ? "location-error" : undefined
                  }
                  disabled={isLoading}
                />
                <FieldError
                  id="location-error"
                  message={fieldErrors.location}
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="companyWebsite"
                  className="text-sm font-medium"
                >
                  Company Website (Optional)
                </label>
                <Input
                  id="companyWebsite"
                  type="url"
                  placeholder="https://example.com"
                  value={formValues.companyWebsite ?? ""}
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
                  disabled={isLoading}
                />
                <FieldError
                  id="company-website-error"
                  message={fieldErrors.companyWebsite}
                />
              </div>
            </>
          )}

          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium">
              Email Address
            </label>
            <Input
              id="email"
              type="email"
              placeholder="Enter your email"
              value={formValues.email}
              onChange={(event) => updateField("email", event.target.value)}
              autoComplete="email"
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "email-error" : undefined}
              disabled={isLoading}
            />
            <FieldError id="email-error" message={fieldErrors.email} />
          </div>

          <div className="space-y-2">
            <label htmlFor="password" className="text-sm font-medium">
              Password
            </label>
            <div className="relative">
              <Input
                id="password"
                type={passwordInputType}
                placeholder="At least 8 characters"
                value={formValues.password}
                onChange={(event) =>
                  updateField("password", event.target.value)
                }
                autoComplete="new-password"
                className="pr-10"
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={
                  fieldErrors.password ? "password-error" : undefined
                }
                disabled={isLoading}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="absolute top-1/2 right-1 -translate-y-1/2"
                onClick={() => setShowPassword((previous) => !previous)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                disabled={isLoading}
              >
                {showPassword ? <EyeOff /> : <Eye />}
              </Button>
            </div>
            <FieldError id="password-error" message={fieldErrors.password} />
          </div>

          <div className="space-y-2">
            <label htmlFor="confirmPassword" className="text-sm font-medium">
              Confirm Password
            </label>
            <div className="relative">
              <Input
                id="confirmPassword"
                type={confirmPasswordInputType}
                placeholder="Re-enter your password"
                value={formValues.confirmPassword}
                onChange={(event) =>
                  updateField("confirmPassword", event.target.value)
                }
                autoComplete="new-password"
                className="pr-10"
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                aria-describedby={
                  fieldErrors.confirmPassword
                    ? "confirm-password-error"
                    : undefined
                }
                disabled={isLoading}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="absolute top-1/2 right-1 -translate-y-1/2"
                onClick={() =>
                  setShowConfirmPassword((previous) => !previous)
                }
                aria-label={
                  showConfirmPassword
                    ? "Hide confirmed password"
                    : "Show confirmed password"
                }
                disabled={isLoading}
              >
                {showConfirmPassword ? <EyeOff /> : <Eye />}
              </Button>
            </div>
            <FieldError
              id="confirm-password-error"
              message={fieldErrors.confirmPassword}
            />
          </div>

          {registrationError && (
            <p className="text-sm text-destructive" role="alert">
              {registrationError}
            </p>
          )}

          {successMessage && (
            <p className="text-sm text-green-600" role="status">
              {successMessage}
            </p>
          )}

          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />}
            {isLoading ? "Creating account..." : "Create Account"}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-foreground underline underline-offset-4"
          >
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
