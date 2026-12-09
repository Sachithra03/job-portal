
import { NextRequest, NextResponse } from "next/server";

import {
  AUTH_COOKIE_NAME,
  verifyAuthToken,
} from "@/lib/auth";

// Get dashboard according to user role
function getDashboardPath(role: "candidate" | "company") {
  return role === "candidate"
    ? "/candidate/dashboard"
    : "/company/dashboard";
}

// Clear invalid authentication cookie
function clearAuthCookie(response: NextResponse) {
  response.cookies.set(AUTH_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });
}

// Next.js Proxy
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  //  Get JWT cookie
  const token = request.cookies.get(
    AUTH_COOKIE_NAME
  )?.value;

  //  Verify JWT token
  const session = token
    ? await verifyAuthToken(token)
    : null;

  //  Identify protected routes
  const isCandidateRoute =
    pathname === "/candidate" ||
    pathname.startsWith("/candidate/");

  const isCompanyRoute =
    pathname === "/company" ||
    pathname.startsWith("/company/");

  //  Identify public authentication pages
  const isAuthPage =
    pathname === "/login" ||
    pathname === "/register";

  //  Protect candidate and company routes
  if (isCandidateRoute || isCompanyRoute) {

    // Redirect unauthenticated users
    if (!session) {
      const response = NextResponse.redirect(
        new URL("/login", request.url)
      );

      if (token) {
        clearAuthCookie(response);
      }

      return response;
    }

    // Check user role
    if (
      (isCandidateRoute && session.role !== "candidate") ||
      (isCompanyRoute && session.role !== "company")
    ) {
      return NextResponse.redirect(
        new URL(
          getDashboardPath(session.role),
          request.url
        )
      );
    }
  }

  //  Redirect authenticated users away from login/register
  if (isAuthPage && session) {
    return NextResponse.redirect(
      new URL(
        getDashboardPath(session.role),
        request.url
      )
    );
  }

  //  Clear expired or invalid cookies on public pages
  if (!session && token) {
    const response = NextResponse.next();

    clearAuthCookie(response);

    return response;
  }

  return NextResponse.next();
}

// Routes where Proxy should execute
export const config = {
  matcher: [
    "/candidate",
    "/candidate/:path*",
    "/company",
    "/company/:path*",
    "/login",
    "/register",
  ],
};
