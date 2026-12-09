import { NextResponse, connection } from "next/server";
import { cookies } from "next/headers";

import { connectDB } from "@/lib/db";
import User from "@/models/User";

import {
  AUTH_COOKIE_NAME,
  verifyAuthToken,
} from "@/lib/auth";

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
    ).select("_id name email role companyName");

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
