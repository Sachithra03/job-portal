
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";

import { connectDB } from "@/lib/db";
import User from "@/models/User";

import {
  AUTH_COOKIE_NAME,
  createAuthToken,
} from "@/lib/auth";

// Login validation schema
const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Invalid email address")
    .max(254),

  password: z
    .string()
    .min(1, "Password is required")
    .max(72, "Password is too long"),
});

export async function POST(request: Request) {
  try {
    //  Read request body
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

    // Validate input
    const validation = loginSchema.safeParse(body);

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

    const { email, password } = validation.data;

    await connectDB();

    //  Find user and explicitly select password
    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid email or password",
        },
        { status: 401 }
      );
    }

    //  Compare password
    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordValid) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid email or password",
        },
        { status: 401 }
      );
    }

    //  Generate JWT token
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
      ...(user.phone ? { phone: user.phone } : {}),
      ...(user.location ? { location: user.location } : {}),
      ...(user.companyDescription
        ? { companyDescription: user.companyDescription }
        : {}),
      ...(user.companyWebsite
        ? { companyWebsite: user.companyWebsite }
        : {}),
    };

    //  Create response
    const response = NextResponse.json(
      {
        success: true,
        message: "Login successful",
        user: safeUser,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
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
    console.error("Login error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Something went wrong during login",
      },
      { status: 500 }
    );
  }
}
