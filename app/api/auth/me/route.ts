import { NextResponse, connection } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";

import { connectDB } from "@/lib/db";
import User from "@/models/User";

import {
  AUTH_COOKIE_NAME,
  verifyAuthToken,
} from "@/lib/auth";

const updateCandidateProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must contain at least 2 characters")
      .max(80, "Name is too long")
      .optional(),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email("Invalid email address")
      .max(254, "Email is too long")
      .optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one profile field must be provided",
  });

const updateCompanyProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Contact person name must contain at least 2 characters")
      .max(80, "Contact person name is too long")
      .optional(),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email("Invalid email address")
      .max(254, "Email is too long")
      .optional(),
    companyName: z
      .string()
      .trim()
      .min(2, "Company name must contain at least 2 characters")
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
    companyDescription: z
      .string()
      .trim()
      .max(2000, "Company description is too long")
      .optional(),
    companyWebsite: z.preprocess(
      (value) =>
        typeof value === "string" && value.trim() === ""
          ? undefined
          : value,
      z
        .string()
        .trim()
        .max(2048, "Company website is too long")
        .url("Enter a valid website URL")
        .optional()
    ),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one profile field must be provided",
  });

// Handle unauthenticated requests
function unauthorizedResponse() {
  const response = NextResponse.json(
    {
      success: false,
      message: "Not authenticated",
    },
    {
      status: 401,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );

  // Clear invalid or expired cookie
  response.cookies.set(AUTH_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });

  return response;
}

// GET /api/auth/me
export async function GET() {

  await connection();

  try {
    // Read cookies
    const cookieStore = await cookies();

    const token = cookieStore.get(
      AUTH_COOKIE_NAME
    )?.value;

    // Check whether token exists
    if (!token) {
      return unauthorizedResponse();
    }

    // Verify JWT token
    const session = await verifyAuthToken(token);

    if (!session) {
      return unauthorizedResponse();
    }

    await connectDB();

    // Find authenticated user
    const user = await User.findById(
      session.userId
    ).select(
      "_id name email role companyName phone location companyDescription companyWebsite"
    );

    if (!user) {
      return unauthorizedResponse();
    }

    // Check current database role
    if (user.role !== session.role) {
      return unauthorizedResponse();
    }

    // Prepare safe user data
    const safeUser = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      ...(user.companyName
        ? { companyName: user.companyName }
        : {}),
      ...(user.phone ? { phone: user.phone } : {}),
      ...(user.location ? { location: user.location } : {}),
      ...(user.companyDescription
        ? { companyDescription: user.companyDescription }
        : {}),
      ...(user.companyWebsite
        ? { companyWebsite: user.companyWebsite }
        : {}),
    };

    // Return authenticated user
    return NextResponse.json(
      {
        success: true,
        message: "User authenticated successfully",
        user: safeUser,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );

  } catch (error) {
    console.error("Auth verification error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Something went wrong",
      },
      {
        status: 500,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  }
}

// PATCH /api/auth/me
export async function PATCH(request: Request) {
  await connection();

  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
    const session = token ? await verifyAuthToken(token) : null;

    if (!session) {
      return unauthorizedResponse();
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid request body",
        },
        { status: 400 }
      );
    }

    const profileSchema =
      session.role === "company"
        ? updateCompanyProfileSchema
        : updateCandidateProfileSchema;

    const validation = profileSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Validation failed",
          errors: validation.error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 }
      );
    }

    await connectDB();

    // Always update the user from the verified session, not a client ID.
    const account = await User.findOne({
      _id: session.userId,
      role: session.role,
    }).select("_id");

    if (!account) {
      return unauthorizedResponse();
    }

    if (validation.data.email) {
      const existingUser = await User.findOne({
        email: validation.data.email,
        _id: { $ne: session.userId },
      }).select("_id");

      if (existingUser) {
        return NextResponse.json(
          {
            success: false,
            message: "An account with this email already exists",
          },
          { status: 409 }
        );
      }
    }

    const user = await User.findOneAndUpdate(
      {
        _id: session.userId,
        role: session.role,
      },
      { $set: validation.data },
      {
        new: true,
        runValidators: true,
      }
      ).select(
        "_id name email role companyName phone location companyDescription companyWebsite"
      );

    if (!user) {
      return unauthorizedResponse();
    }

    return NextResponse.json(
      {
        success: true,
        message: "Profile updated successfully",
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
          ...(user.companyName
            ? { companyName: user.companyName }
            : {}),
          ...(user.phone ? { phone: user.phone } : {}),
          ...(user.location ? { location: user.location } : {}),
          ...(user.companyDescription
            ? { companyDescription: user.companyDescription }
            : {}),
          ...(user.companyWebsite
            ? { companyWebsite: user.companyWebsite }
            : {}),
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Candidate profile update error:", error);

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "An account with this email already exists",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "Something went wrong while updating your profile",
      },
      { status: 500 }
    );
  }
}
