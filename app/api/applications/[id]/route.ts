import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { connectDB } from "@/lib/db";
import Application from "@/models/Application";
import Job from "@/models/Job";
import User from "@/models/User";

import {
  AUTH_COOKIE_NAME,
  verifyAuthToken,
} from "@/lib/auth";

// Route parameters
interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

const updateStatusSchema = z.object({
  status: z.enum([
    "pending",
    "reviewed",
    "shortlisted",
    "rejected",
  ]),
}).strict();

// Update application status
export async function PATCH(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    const token = request.cookies.get(
      AUTH_COOKIE_NAME
    )?.value;

    const auth = token
      ? await verifyAuthToken(token)
      : null;

    if (!auth) {
      return NextResponse.json(
        {
          success: false,
          message: "Authentication required",
        },
        { status: 401 }
      );
    }

    if (auth.role !== "company") {
      return NextResponse.json(
        {
          success: false,
          message: "Only companies can update application status",
        },
        { status: 403 }
      );
    }

    //  Validate application ID
    const { id } = await params;

    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid application ID",
        },
        { status: 400 }
      );
    }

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

    //  Validate application status
    const validation = updateStatusSchema.safeParse(body);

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

    //  Verify company account
    const company = await User.findOne({
      _id: auth.userId,
      role: "company",
    }).select("_id");

    if (!company) {
      return NextResponse.json(
        {
          success: false,
          message: "Company account is not authorized",
        },
        { status: 403 }
      );
    }

    //  Find application
    const application = await Application.findById(id)
      .select("job");

    if (!application) {
      return NextResponse.json(
        {
          success: false,
          message: "Application not found",
        },
        { status: 404 }
      );
    }

    //  Verify job ownership
    const job = await Job.findOne({
      _id: application.job,
      company: auth.userId,
    }).select("_id");

    if (!job) {
      return NextResponse.json(
        {
          success: false,
          message: "Application not found",
        },
        { status: 404 }
      );
    }

    //  Update application status
    const updatedApplication =
      await Application.findOneAndUpdate(
        {
          _id: id,
          job: job._id,
        },
        {
          $set: {
            status: validation.data.status,
          },
        },
        {
          returnDocument: "after",
          runValidators: true,
        }
      )
        .select(
          "job candidate status cvFileName createdAt updatedAt"
        )
        .lean();

    if (!updatedApplication) {
      return NextResponse.json(
        {
          success: false,
          message: "Application not found",
        },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Application status updated successfully",
        application: updatedApplication,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "private, no-store",
        },
      }
    );

  } catch (error) {
    console.error("Update Application Status Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Something went wrong while updating application status",
      },
      { status: 500 }
    );
  }
}
