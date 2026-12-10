import { NextRequest, NextResponse, connection } from "next/server";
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
  jobId: z.string().regex(
    /^[0-9a-fA-F]{24}$/,
    "Invalid job ID"
  ).optional(),

  search: z.string().trim().max(100).optional(),

  status: z.enum([
    "pending",
    "reviewed",
    "shortlisted",
    "rejected",
  ]).optional(),

  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(50).default(10),
});

// Escape special regex characters
function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Get company applicants
export async function GET(request: NextRequest) {
  await connection();

  try {
    // Get authentication token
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

    // Check company role
    if (auth.role !== "company") {
      return NextResponse.json(
        {
          success: false,
          message: "Only companies can access this resource",
        },
        { status: 403 }
      );
    }

    // Read query parameters
    const params = request.nextUrl.searchParams;

    const validation = querySchema.safeParse({
      jobId: params.get("jobId") || undefined,
      search: params.get("search") || undefined,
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
      jobId,
      search,
      status,
      page,
      limit,
    } = validation.data;

    await connectDB();

    // Verify company account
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

    // Find jobs owned by the company
    const companyJobs = await Job.find({
      company: auth.userId,
      ...(jobId ? { _id: jobId } : {}),
    })
      .select("_id")
      .lean();

    // Check job ownership
    if (jobId && companyJobs.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Job not found",
        },
        { status: 404 }
      );
    }

    // Extract company job IDs
    const jobIds = companyJobs.map(
      (job) => job._id
    );

    // Application filter type
    type ApplicationFilter = {
      job: {
        $in: typeof jobIds;
      };

      status?: NonNullable<typeof status>;

      $or?: Array<
        | {
            candidate: {
              $in: typeof jobIds;
            };
          }
        | {
            job: {
              $in: typeof jobIds;
            };
          }
      >;
    };

    // Build application filter
    const filter: ApplicationFilter = {
      job: {
        $in: jobIds,
      },

      ...(status ? { status } : {}),
    };

    // Search candidates and job titles
    if (search) {
      const searchRegex = new RegExp(
        escapeRegex(search),
        "i"
      );

      const [
        matchingCandidates,
        matchingJobs,
      ] = await Promise.all([

        // Search candidate name and email
        User.find({
          role: "candidate",
          $or: [
            { name: searchRegex },
            { email: searchRegex },
          ],
        })
          .select("_id")
          .lean(),

        // Search company job titles
        Job.find({
          company: auth.userId,
          title: searchRegex,
        })
          .select("_id")
          .lean(),

      ]);

      // Extract matching candidate IDs
      const candidateIds = matchingCandidates.map(
        (candidate) => candidate._id
      );

      // Extract matching job IDs
      const matchingJobIds = matchingJobs.map(
        (job) => job._id
      );

      // Match candidate OR job title
      filter.$or = [
        {
          candidate: {
            $in: candidateIds,
          },
        },
        {
          job: {
            $in: matchingJobIds,
          },
        },
      ];
    }

    // Pagination
    const skip = (page - 1) * limit;

    // Retrieve applications and total count
    const [applications, total] = await Promise.all([

      Application.find(filter)
        .select(
          "job candidate status coverLetter cvFileName cvMimeType cvSize createdAt updatedAt"
        )
        .populate({
          path: "candidate",
          model: User,
          select: "name email",
        })
        .populate({
          path: "job",
          model: Job,
          select: "title location jobType status",
        })
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Application.countDocuments(filter),

    ]);

    // Calculate pagination
    const totalPages = Math.ceil(total / limit);

    // Return response
    return NextResponse.json(
      {
        success: true,
        message: "Company applicants retrieved successfully",

        applications,

        pagination: {
          total,
          page,
          limit,
          totalPages,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1 && total > 0,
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
    console.error("Get Company Applicants Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Something went wrong while retrieving applicants",
      },
      { status: 500 }
    );
  }
}
