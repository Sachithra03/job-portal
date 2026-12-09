import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { connectDB } from "@/lib/db";
import Job from "@/models/Job";
import User from "@/models/User";

import {
    AUTH_COOKIE_NAME,
    verifyAuthToken,
} from "@/lib/auth";



const jobQuerySchema = z.object({
    search: z.string().trim().max(100).optional(),

    location: z.string().trim().max(120).optional(),

    jobType: z.enum([
        "full-time",
        "part-time",
        "internship",
        "contract",
    ]).optional(),

    experienceLevel: z.string().trim().max(100).optional(),

    salaryMin: z.coerce.number().min(0).optional(),

    salaryMax: z.coerce.number().min(0).optional(),

    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(50).default(10),

    sort: z.enum([
        "newest",
        "oldest",
        "salary-high",
        "salary-low",
    ]).default("newest"),

}).refine(
    (data) =>
        data.salaryMin === undefined ||
        data.salaryMax === undefined ||
        data.salaryMin <= data.salaryMax,
    {
        message: "Minimum salary cannot exceed maximum salary",
        path: ["salaryMax"],
    }
);

// Escape special regex characters
function escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}


// Job creation validation schema
const createJobSchema = z.object({
    title: z
        .string()
        .trim()
        .min(3, "Job title must contain at least 3 characters")
        .max(120),

    description: z
        .string()
        .trim()
        .min(20, "Description must contain at least 20 characters")
        .max(10000),

    location: z
        .string()
        .trim()
        .min(2, "Location is required")
        .max(120),

    jobType: z.enum([
        "full-time",
        "part-time",
        "internship",
        "contract",
    ]),

    salaryMin: z.number().min(0).optional(),

    salaryMax: z.number().min(0).optional(),

    experienceLevel: z
        .string()
        .trim()
        .max(100)
        .optional(),

    skills: z
        .array(z.string().trim().min(1))
        .max(30)
        .default([]),

}).refine(
    (data) =>
        data.salaryMin === undefined ||
        data.salaryMax === undefined ||
        data.salaryMin <= data.salaryMax,
    {
        message: "Minimum salary cannot exceed maximum salary",
        path: ["salaryMax"],
    }
);

// Create Job API
export async function POST(request: NextRequest) {
    try {
        //  Get authentication token
        const token = request.cookies.get(
            AUTH_COOKIE_NAME
        )?.value;

        if (!token) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Authentication required",
                },
                { status: 401 }
            );
        }

        //  Verify JWT token
        const auth = await verifyAuthToken(token);

        if (!auth) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Invalid or expired session",
                },
                { status: 401 }
            );
        }

        //  Check company role
        if (auth.role !== "company") {
            return NextResponse.json(
                {
                    success: false,
                    message: "Only companies can create jobs",
                },
                { status: 403 }
            );
        }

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

        //  Validate job details
        const validation = createJobSchema.safeParse(body);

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

        //  Create job
        const job = await Job.create({
            ...validation.data,
            company: auth.userId,
        });

        //  Return successful response
        return NextResponse.json(
            {
                success: true,
                message: "Job created successfully",
                job,
            },
            { status: 201 }
        );

    } catch (error) {
        console.error("Create Job Error:", error);

        return NextResponse.json(
            {
                success: false,
                message: "Something went wrong while creating the job",
            },
            { status: 500 }
        );
    }
}

// GET Jobs
export async function GET(request: NextRequest) {
    try {
        //  Read query parameters
        const params = request.nextUrl.searchParams;

        const rawQuery = {
            search: params.get("search") || undefined,
            location: params.get("location") || undefined,
            jobType: params.get("jobType") || undefined,
            experienceLevel:
                params.get("experienceLevel") || undefined,

            salaryMin: params.get("salaryMin") || undefined,
            salaryMax: params.get("salaryMax") || undefined,

            page: params.get("page") ?? undefined,
            limit: params.get("limit") ?? undefined,
            sort: params.get("sort") ?? undefined,
        };

        //  Validate query parameters
        const validation = jobQuerySchema.safeParse(rawQuery);

        if (!validation.success) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Invalid search parameters",
                    errors: validation.error.issues.map((issue) => ({
                        field: issue.path.join("."),
                        message: issue.message,
                    })),
                },
                { status: 400 }
            );
        }

        const {
            search,
            location,
            jobType,
            experienceLevel,
            salaryMin,
            salaryMax,
            page,
            limit,
            sort,
        } = validation.data;

        await connectDB();


        // Build MongoDB filter
        const filter = {
            status: "active" as const,

            ...(search
                ? {
                    $or: [
                        {
                            title: new RegExp(escapeRegex(search), "i"),
                        },
                        {
                            description: new RegExp(escapeRegex(search), "i"),
                        },
                        {
                            location: new RegExp(escapeRegex(search), "i"),
                        },
                    ],
                }
                : {}),

            ...(location
                ? {
                    location: new RegExp(escapeRegex(location), "i"),
                }
                : {}),

            ...(jobType ? { jobType } : {}),

            ...(experienceLevel
                ? {
                    experienceLevel: new RegExp(
                        escapeRegex(experienceLevel),
                        "i"
                    ),
                }
                : {}),

            ...(salaryMin !== undefined
                ? {
                    salaryMax: { $gte: salaryMin },
                }
                : {}),

            ...(salaryMax !== undefined
                ? {
                    salaryMin: { $lte: salaryMax },
                }
                : {}),
        };

        // Sorting
        const sortOptions: Record<string, 1 | -1> =
            sort === "oldest"
                ? { createdAt: 1 }
                : sort === "salary-high"
                    ? { salaryMax: -1, createdAt: -1 }
                    : sort === "salary-low"
                        ? { salaryMin: 1, createdAt: -1 }
                        : { createdAt: -1 };

        //  Pagination
        const skip = (page - 1) * limit;

        // Fetch jobs and total count

        // Fetch jobs and total count
        const [jobs, total] = await Promise.all([
            Job.find(filter)
                .populate({
                    path: "company",
                    select: "name companyName",
                    model: User,
                })
                .sort(sortOptions)
                .skip(skip)
                .limit(limit)
                .lean(),

            Job.countDocuments(filter),
        ]);


        //  Calculate pagination details
        const totalPages = Math.ceil(total / limit);

        //  Return response
        return NextResponse.json(
            {
                success: true,
                message: "Jobs retrieved successfully",

                jobs,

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
                    "Cache-Control": "no-store",
                },
            }
        );

    } catch (error) {
        console.error("Get Jobs Error:", error);

        return NextResponse.json(
            {
                success: false,
                message: "Something went wrong while retrieving jobs",
            },
            { status: 500 }
        );
    }
}

