
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";

import { connectDB } from "@/lib/db";
import User from "@/models/User";

import {
  AUTH_COOKIE_NAME,
  createAuthToken,
} from "@/lib/auth";

// Registration validation schema
const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must contain at least 2 characters")
      .max(80),

    email: z
      .string()
      .trim()
      .toLowerCase()
      .email("Invalid email address")
      .max(254),

    password: z
      .string()
      .min(8, "Password must contain at least 8 characters")
      .max(72, "Password is too long"),

    role: z.enum(["candidate", "company"]),

    companyName: z
      .string()
      .trim()
      .max(120)
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === "company" && !data.companyName) {
      ctx.addIssue({
        code: "custom",
        path: ["companyName"],
        message: "Company name is required",
      });
    }
  });

export async function POST(request: Request) {
  try {
    // Read request body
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

    //  Validate input
    const validation = registerSchema.safeParse(body);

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

    const {
      name,
      email,
      password,
      role,
      companyName,
    } = validation.data;

    //  Connect to MongoDB
    await connectDB();

    // Check existing user
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return NextResponse.json(
        {
          success: false,
          message: "An account with this email already exists",
        },
        { status: 409 }
      );
    }

    //  Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    //  Create user
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role,
      ...(role === "company" ? { companyName } : {}),
    });

    //  Generate JWT
    const token = await createAuthToken({
      userId: user._id.toString(),
      role: user.role,
    });

    //  Prepare safe user response
    const safeUser = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      ...(user.companyName
        ? { companyName: user.companyName }
        : {}),
    };

    //  Create response
    const response = NextResponse.json(
      {
        success: true,
        message: "Registration successful",
        user: safeUser,
      },
      { status: 201 }
    );

    //  Set persistent HttpOnly cookie
    response.cookies.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });

    return response;
  } catch (error) {
    console.error("Registration error:", error);

    // Handle duplicate email index errors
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
        message: "Something went wrong during registration",
      },
      { status: 500 }
    );
  }
}
