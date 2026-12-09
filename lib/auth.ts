import { SignJWT, jwtVerify } from "jose";
import type { UserRole } from "@/types/auth";

export const AUTH_COOKIE_NAME = "job_portal_token";

interface AuthPayload {
  userId: string;
  role: UserRole;
}

function getSecretKey() {
  const secret = process.env.AUTH_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      "AUTH_SECRET must contain at least 32 characters"
    );
  }

  return new TextEncoder().encode(secret);
}

// Create JWT Token
export async function createAuthToken(
  payload: AuthPayload
): Promise<string> {
  return new SignJWT({
    role: payload.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.userId)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

// Verify JWT Token
export async function verifyAuthToken(token: string) {
  try {
    const { payload } = await jwtVerify(
      token,
      getSecretKey()
    );

    if (
      !payload.sub ||
      (payload.role !== "candidate" &&
        payload.role !== "company")
    ) {
      return null;
    }

    return {
      userId: payload.sub,
      role: payload.role as UserRole,
    };
  } catch {
    return null;
  }
}
