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

// Query parameter validation
const querySchema = z.object({
  status: z.enum([
    "pending",
    "reviewed",
    "shortlisted",
    "rejected",
  ]).optional(),

  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(50).default(10),
});

// Get candidate's own applications
export async function GET(request: NextRequest) {
  // Get authentication token
  const token = request.cookies.get(
    AUTH_COOKIE_NAME
  )?.value;
  try {

    const auth = token
      ? await verifyAuthToken(token)
      : null;

    // Check authentication
    if (!auth) {
      return NextResponse.json(
        {
          success: false,
          message: "Authentication required",
        },
        { status: 401 }
      );
    }

    // Check candidate role
    if (auth.role !== "candidate") {
      return NextResponse.json(
        {
          success: false,
          message: "Only candidates can access this resource",
        },
        { status: 403 }
      );
    }

    // Validate query parameters
    const params = request.nextUrl.searchParams;

    const validation = querySchema.safeParse({
      status: params.get("status") || undefined,
      page: params.get("page") ?? undefined,
      limit: params.get("limit") ?? undefined,
    });

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid query parameters",
          errors: validation.error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 }
      );
    }

    const {
      status,
      page,
      limit,
    } = validation.data;

    await connectDB();

    // Verify candidate account
    const candidate = await User.findOne({
      _id: auth.userId,
      role: "candidate",
    }).select("_id");

    if (!candidate) {
      return NextResponse.json(
        {
          success: false,
          message: "Candidate account is not authorized",
        },
        { status: 403 }
      );
    }

    // Build base application filter
    const baseFilter = {
      candidate: auth.userId,
    };

    // Apply status filter
    const filter = {
      ...baseFilter,
      ...(status ? { status } : {}),
    };

    // Pagination
    const skip = (page - 1) * limit;

    // Retrieve applications, pagination and statistics
    const [
      applications,
      total,
      totalApplications,
      pendingCount,
      reviewedCount,
      shortlistedCount,
      rejectedCount,
    ] = await Promise.all([

      // Get candidate applications
      Application.find(filter)
        .select(
          "job status coverLetter cvFileName cvMimeType cvSize createdAt updatedAt"
        )
        .populate({
          path: "job",
          model: Job,
          select:
            "title location jobType status company salaryMin salaryMax",
          populate: {
            path: "company",
            model: User,
            select: "name companyName",
          },
        })
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      // Total applications matching current filter
      Application.countDocuments(filter),

      // Total applications regardless of status
      Application.countDocuments(baseFilter),

      // Pending applications
      Application.countDocuments({
        ...baseFilter,
        status: "pending",
      }),

      // Reviewed applications
      Application.countDocuments({
        ...baseFilter,
        status: "reviewed",
      }),

      // Shortlisted applications
      Application.countDocuments({
        ...baseFilter,
        status: "shortlisted",
      }),

      // Rejected applications
      Application.countDocuments({
        ...baseFilter,
        status: "rejected",
      }),

    ]);

    // Calculate pagination details
    const totalPages = Math.ceil(total / limit);

    // Return successful response
    return NextResponse.json(
      {
        success: true,
        message: "Applications retrieved successfully",

        applications,

        // Application pagination
        pagination: {
          total,
          page,
          limit,
          totalPages,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1 && total > 0,
        },

        // Candidate application statistics
        statistics: {
          total: totalApplications,
          pending: pendingCount,
          reviewed: reviewedCount,
          shortlisted: shortlistedCount,
          rejected: rejectedCount,
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "private, no-store",
        },
      }
    );

  } catch (error) {
    console.error(
      "Get Candidate Applications Error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        message: "Something went wrong while retrieving applications",
      },
      { status: 500 }
    );
  }
}
